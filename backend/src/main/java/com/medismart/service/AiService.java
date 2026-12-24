package com.medismart.service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Talks to an LLM and always answers.
 *
 * <p>Order of preference:</p>
 * <ol>
 *   <li><b>Gemini</b> - when {@code GEMINI_API_KEY} is configured (free tier).</li>
 *   <li><b>Ollama</b> - when {@code AI_PROVIDER=ollama} and a local Ollama is running.</li>
 *   <li><b>Offline rule engine</b> - deterministic fallback so the demo works with no
 *       internet and no API key at all.</li>
 * </ol>
 *
 * <p>The AI never diagnoses. Symptom text is only summarised for the doctor, and
 * report values are only explained in simple language for the patient.</p>
 */
@Service
public class AiService {

    private static final Logger log = LoggerFactory.getLogger(AiService.class);

    private static final String SYMPTOM_PROMPT = """
            You are a medical scribe in a hospital. Convert the patient's own words into a SHORT
            clinical summary for the doctor who is about to see the patient.
            Rules:
            - Maximum 60 words.
            - Use clinical wording a doctor understands.
            - Never give a diagnosis and never prescribe medicines. Wording like "possible" or
              "suggest basic investigations" is fine.
            - Reply with plain text only: no markdown, no headings, no bullet characters.

            Patient's words: "%s"
            """;

    private static final String REPORT_PROMPT = """
            You explain medical reports to a patient who has no medical knowledge.
            Explain the values below in very simple, calm, non-scary English.
            Rules:
            - For each value: what it means, whether it looks normal / low / high, and what simple
              food or lifestyle step may help.
            - Never use scary words and never diagnose.
            - Always finish with exactly this sentence:
              "This is a general explanation, not a diagnosis. Please show this report to your doctor."
            - Maximum 150 words, plain text only.

            Report values: "%s"
            """;

    private static final String NO_DIAGNOSIS_FOOTER =
            "This is a general explanation, not a diagnosis. Please show this report to your doctor.";

    /** Marker used by the offline explainer. */
    private record Lab(String keyword, String label, double low, double high, String unit,
                       String lowNote, String highNote) {
    }

    private static final List<Lab> LABS = List.of(
            new Lab("hemoglobin", "Hemoglobin (Hb)", 12, 16, "g/dL",
                    "This is slightly low. Iron rich food like spinach, dates, jaggery, beetroot and beans helps.",
                    "This looks a little high, your doctor will interpret it with your other values."),
            new Lab("wbc", "WBC (white blood cells)", 4000, 10000, "/uL",
                    "A low WBC can happen after some infections or medicines. Your doctor may want a recheck.",
                    "A high WBC usually means your body is fighting an infection."),
            new Lab("leucocyte", "WBC (white blood cells)", 4000, 10000, "/uL",
                    "A low WBC can happen after some infections or medicines.",
                    "A high WBC usually means your body is fighting an infection."),
            new Lab("platelet", "Platelets", 150000, 450000, "/uL",
                    "Platelets are a bit low, so avoid injuries and see your doctor for a recheck.",
                    "Platelets are a little high, often seen with infections or inflammation."),
            new Lab("hba1c", "HbA1c (3 month sugar)", 4.0, 5.6, "%",
                    "Your average sugar looks well controlled.",
                    "Your average sugar is higher than normal. Cut down sweets and fried food and walk daily."),
            new Lab("sugar", "Blood Sugar", 70, 100, "mg/dL",
                    "Sugar is on the lower side, do not skip meals.",
                    "Sugar is higher than normal. Reduce sweets and fried food, walk daily and consult your doctor."),
            new Lab("glucose", "Blood Glucose", 70, 100, "mg/dL",
                    "Sugar is on the lower side, do not skip meals.",
                    "Sugar is higher than normal. Reduce sweets and fried food, and consult your doctor."),
            new Lab("cholesterol", "Cholesterol", 125, 200, "mg/dL",
                    "This is fine. Keep eating fresh home food.",
                    "Cholesterol is a bit high. Reduce oily and fried food, add salads and exercise daily."),
            new Lab("triglyceride", "Triglycerides", 50, 150, "mg/dL",
                    "This is fine.",
                    "Triglycerides are a bit high. Avoid sugary drinks and fried snacks."),
            new Lab("tsh", "Thyroid (TSH)", 0.4, 4.0, "mIU/L",
                    "Thyroid level is on the higher side of active - your doctor will interpret this.",
                    "Thyroid (TSH) is high, which can make you feel tired or gain weight. Please consult your doctor."),
            new Lab("vitamind", "Vitamin D", 30, 100, "ng/mL",
                    "Vitamin D is low. Get 15 minutes of morning sunlight and ask your doctor about supplements.",
                    "Vitamin D is on the higher side, your doctor will guide you."),
            new Lab("creatinine", "Creatinine (kidney)", 0.6, 1.2, "mg/dL",
                    "This is in the normal range.",
                    "Creatinine is high, which is related to the kidneys. Please show this to your doctor."),
            new Lab("esr", "ESR (inflammation)", 0, 20, "mm/hr",
                    "Your inflammation marker is normal.",
                    "ESR is a little high, which can happen with any infection or inflammation."),
            new Lab("sgpt", "SGPT / ALT (liver)", 7, 56, "U/L",
                    "Liver value is fine.",
                    "SGPT is a little high. Avoid alcohol and oily food, and ask your doctor to recheck."),
            new Lab("sgot", "SGOT / AST (liver)", 10, 40, "U/L",
                    "Liver value is fine.",
                    "SGOT is a little high. Avoid alcohol and oily food, and ask your doctor to recheck."),
            new Lab("urea", "Urea", 15, 45, "mg/dL",
                    "This is in the normal range.",
                    "Urea is a little high, please drink enough water and consult your doctor."),
            new Lab("calcium", "Calcium", 8.5, 10.5, "mg/dL",
                    "Calcium is a little low. Milk, curd and green leafy vegetables help.",
                    "Calcium is a little high, your doctor will interpret this."),
            new Lab("bilirubin", "Bilirubin", 0.2, 1.2, "mg/dL",
                    "This is in the normal range.",
                    "Bilirubin is a little high, please consult your doctor.")
    );

    private static final Pattern VALUE_PATTERN =
            Pattern.compile("([A-Za-z][A-Za-z0-9 %/._-]{1,40}?)\\s*[:=]?\\s*([0-9]+(?:\\.[0-9]+)?)");

    private static final Pattern DURATION_PATTERN =
            Pattern.compile("(\\d+)\\s*(days|day|weeks|week|months|month|hours|hour)");

    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    @Value("${medismart.ai.provider:auto}")
    private String provider;

    @Value("${medismart.ai.gemini.api-key:}")
    private String geminiApiKey;

    @Value("${medismart.ai.gemini.model:gemini-1.5-flash}")
    private String geminiModel;

    @Value("${medismart.ai.gemini.base-url:https://generativelanguage.googleapis.com/v1beta/models}")
    private String geminiBaseUrl;

    @Value("${medismart.ai.ollama.base-url:http://localhost:11434}")
    private String ollamaBaseUrl;

    @Value("${medismart.ai.ollama.model:llama3.2}")
    private String ollamaModel;

    public AiService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(4000);
        factory.setReadTimeout(20000);
        this.restClient = RestClient.builder().requestFactory(factory).build();
    }

    // ------------------------------------------------------------------ public

    /** Short clinical summary of the patient's symptoms, for the doctor. */
    public String summarizeSymptoms(String symptoms) {
        if (symptoms == null || symptoms.isBlank()) {
            return "No symptoms recorded for this token.";
        }
        String fromLlm = callProvider(SYMPTOM_PROMPT.formatted(symptoms.trim()));
        return (fromLlm != null && !fromLlm.isBlank()) ? fromLlm.trim() : offlineSummarize(symptoms);
    }

    /** Plain-English explanation of a medical report, for the patient. */
    public String explainReport(String reportText) {
        if (reportText == null || reportText.isBlank()) {
            return "Please paste your report values, for example: Hemoglobin 11.2, WBC 11000.";
        }
        String fromLlm = callProvider(REPORT_PROMPT.formatted(reportText.trim()));
        return (fromLlm != null && !fromLlm.isBlank()) ? fromLlm.trim() : offlineExplainReport(reportText);
    }

    public boolean isLlmConfigured() {
        return geminiEnabled() || ollamaEnabled();
    }

    // ----------------------------------------------------------------- provider

    private String callProvider(String prompt) {
        if (geminiEnabled()) {
            try {
                return callGemini(prompt);
            } catch (Exception ex) {
                log.warn("Gemini call failed ({}). Falling back to the offline engine.", ex.getMessage());
            }
        }
        if (ollamaEnabled()) {
            try {
                return callOllama(prompt);
            } catch (Exception ex) {
                log.warn("Ollama call failed ({}). Falling back to the offline engine.", ex.getMessage());
            }
        }
        return null;
    }

    private boolean geminiEnabled() {
        String p = provider == null ? "auto" : provider.trim().toLowerCase(Locale.ROOT);
        return switch (p) {
            case "gemini" -> true;
            case "ollama", "fallback", "off", "none" -> false;
            default -> geminiApiKey != null && !geminiApiKey.isBlank(); // "auto"
        };
    }

    private boolean ollamaEnabled() {
        return provider != null && "ollama".equalsIgnoreCase(provider.trim());
    }

    private String callGemini(String prompt) throws Exception {
        String url = "%s/%s:generateContent?key=%s".formatted(geminiBaseUrl, geminiModel, geminiApiKey);
        Map<String, Object> body = Map.of(
                "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))),
                "generationConfig", Map.of("temperature", 0.3, "maxOutputTokens", 512));

        String raw = restClient.post()
                .uri(url)
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(String.class);

        JsonNode text = objectMapper.readTree(raw)
                .path("candidates").path(0).path("content").path("parts").path(0).path("text");
        return text.isMissingNode() || text.isNull() ? null : text.asText();
    }

    private String callOllama(String prompt) throws Exception {
        Map<String, Object> body = Map.of(
                "model", ollamaModel,
                "prompt", prompt,
                "stream", false);

        String raw = restClient.post()
                .uri(ollamaBaseUrl + "/api/generate")
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(String.class);

        JsonNode response = objectMapper.readTree(raw).path("response");
        return response.isMissingNode() || response.isNull() ? null : response.asText();
    }

    // ------------------------------------------------------------ offline rules

    String offlineSummarize(String symptoms) {
        String lower = symptoms.toLowerCase(Locale.ROOT);
        List<String> findings = new ArrayList<>();

        if (containsAny(lower, "fever", "temperature", "100", "101", "102", "103")) findings.add("fever");
        if (lower.contains("cough")) findings.add("cough");
        if (containsAny(lower, "cold", "sneeze", "runny nose", "rhinorrhoea")) findings.add("cold / runny nose");
        if (lower.contains("headache")) findings.add("headache");
        if (containsAny(lower, "throat")) findings.add("sore throat");
        if (containsAny(lower, "vomit", "nausea")) findings.add("nausea / vomiting");
        if (containsAny(lower, "loose", "diarrh")) findings.add("loose motions");
        if (containsAny(lower, "stomach", "abdomen", "abdominal")) findings.add("abdominal discomfort");
        if (containsAny(lower, "breath", "wheez")) findings.add("breathing difficulty");
        if (containsAny(lower, "rash", "itch")) findings.add("skin rash / itching");
        if (containsAny(lower, "body ache", "bodyache", "myalgia", "body pain")) findings.add("generalised body ache");
        if (containsAny(lower, "joint")) findings.add("joint pain");
        if (containsAny(lower, "gidd", "dizzi")) findings.add("giddiness");

        StringBuilder summary = new StringBuilder("Patient reports ");
        if (findings.isEmpty()) {
            summary.append("the symptoms described below");
        } else {
            summary.append(String.join(", ", findings));
        }

        Matcher duration = DURATION_PATTERN.matcher(lower);
        if (duration.find()) {
            summary.append(" for ").append(duration.group(1)).append(" ").append(duration.group(2));
        }
        summary.append(". ");

        boolean feverish = findings.contains("fever");
        if (feverish && findings.contains("cough")) {
            summary.append("Pattern suggests a possible viral upper respiratory infection; "
                    + "suggest CBC and routine viral fever workup. ");
        } else if (feverish) {
            summary.append("Fever documented - suggest CBC and clinical correlation. ");
        } else if (findings.contains("loose motions") || findings.contains("nausea / vomiting")) {
            summary.append("Suggest oral rehydration advice and basic workup if symptoms persist. ");
        } else {
            summary.append("No red-flag symptoms described; clinical correlation advised. ");
        }

        summary.append("(AI summary only - not a diagnosis.)");
        return summary.toString();
    }

    String offlineExplainReport(String reportText) {
        Matcher matcher = VALUE_PATTERN.matcher(reportText);
        Map<String, String> lines = new LinkedHashMap<>();

        while (matcher.find()) {
            String rawName = matcher.group(1).trim();
            String normalized = rawName.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
            if (normalized.isEmpty()) {
                continue;
            }
            double value;
            try {
                value = Double.parseDouble(matcher.group(2));
            } catch (NumberFormatException ex) {
                continue;
            }
            for (Lab lab : LABS) {
                if (normalized.contains(lab.keyword())) {
                    lines.putIfAbsent(lab.label(), describe(lab, value));
                    break;
                }
            }
        }

        if (lines.isEmpty()) {
            return "We could not find any standard lab values in the text you gave.\n"
                    + "Please paste the values like this: Hemoglobin 11.2, WBC 11000, Cholesterol 210.\n\n"
                    + NO_DIAGNOSIS_FOOTER;
        }

        StringBuilder out = new StringBuilder("Here is your report explained in simple words:\n\n");
        lines.values().forEach(line -> out.append("- ").append(line).append('\n'));
        out.append('\n').append(NO_DIAGNOSIS_FOOTER);
        return out.toString();
    }

    private String describe(Lab lab, double value) {
        String shown = format(value);
        if (value < lab.low()) {
            return "%s is %s %s, which is a little LOW (normal is %s - %s %s). %s"
                    .formatted(lab.label(), shown, lab.unit(), format(lab.low()), format(lab.high()), lab.unit(), lab.lowNote());
        }
        if (value > lab.high()) {
            return "%s is %s %s, which is a little HIGH (normal is %s - %s %s). %s"
                    .formatted(lab.label(), shown, lab.unit(), format(lab.low()), format(lab.high()), lab.unit(), lab.highNote());
        }
        return "%s is %s %s, inside the normal range (%s - %s %s). This looks fine."
                .formatted(lab.label(), shown, lab.unit(), format(lab.low()), format(lab.high()), lab.unit());
    }

    private static String format(double value) {
        if (value == Math.rint(value)) {
            return String.valueOf((long) value);
        }
        return String.valueOf(value);
    }

    private static boolean containsAny(String haystack, String... needles) {
        for (String needle : needles) {
            if (haystack.contains(needle)) {
                return true;
            }
        }
        return false;
    }
}

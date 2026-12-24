package com.medismart.service;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * The offline fallback engine: the AI features must still work with no API key
 * and no internet, which is what makes the demo reliable.
 */
@DisplayName("AiService - offline fallback engine")
class AiServiceTest {

    private AiService aiService;

    @BeforeEach
    void setUp() {
        aiService = new AiService(new ObjectMapper());
        // force the deterministic offline engine - no network calls in unit tests
        ReflectionTestUtils.setField(aiService, "provider", "fallback");
        ReflectionTestUtils.setField(aiService, "geminiApiKey", "");
    }

    @Test
    @DisplayName("no LLM is used in fallback mode")
    void fallbackModeUsesNoLlm() {
        assertThat(aiService.isLlmConfigured()).isFalse();
    }

    @Test
    @DisplayName("symptom summary combines fever + cough + duration and never diagnoses")
    void summarisesSymptoms() {
        String summary = aiService.summarizeSymptoms("Fever 101F for 2 days, Cough, Headache");

        assertThat(summary)
                .contains("fever")
                .contains("cough")
                .contains("headache")
                .contains("2 days")
                .containsIgnoringCase("not a diagnosis");
    }

    @Test
    @DisplayName("empty symptoms are handled gracefully")
    void handlesEmptySymptoms() {
        assertThat(aiService.summarizeSymptoms("  ")).contains("No symptoms");
        assertThat(aiService.summarizeSymptoms(null)).contains("No symptoms");
    }

    @Test
    @DisplayName("report explainer flags a low haemoglobin in simple, kind language")
    void explainsLowHemoglobin() {
        String explanation = aiService.explainReport("Hemoglobin 11.2");

        assertThat(explanation)
                .contains("Hemoglobin")
                .contains("LOW")
                .containsIgnoringCase("iron")
                .contains("This is a general explanation, not a diagnosis");
    }

    @Test
    @DisplayName("report explainer flags a high WBC as an infection, without scary words")
    void explainsHighWbc() {
        String explanation = aiService.explainReport("Hemoglobin 11.2, WBC 11000");

        assertThat(explanation).contains("Hemoglobin").contains("WBC").contains("HIGH");
        assertThat(explanation.toLowerCase()).doesNotContain("cancer").doesNotContain("tumour");
    }

    @Test
    @DisplayName("a normal value is reported as normal")
    void explainsNormalValue() {
        assertThat(aiService.explainReport("Cholesterol 170")).contains("normal range");
    }

    @Test
    @DisplayName("unreadable input asks the patient for values in a clear format")
    void handlesUnreadableInput() {
        assertThat(aiService.explainReport("I feel weak and tired"))
                .contains("could not find any standard lab values")
                .contains("Hemoglobin 11.2");
    }
}

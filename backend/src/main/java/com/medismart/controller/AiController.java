package com.medismart.controller;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.medismart.dto.AiTextResponse;
import com.medismart.dto.ReportExplainRequest;
import com.medismart.dto.ReportExplainResponse;
import com.medismart.dto.SymptomRequest;
import com.medismart.service.AiService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
public class AiController {

    private final AiService aiService;

    /** Turns the patient's plain words into a short clinical summary for the doctor. */
    @PostMapping("/symptom-summary")
    public AiTextResponse symptomSummary(@Valid @RequestBody SymptomRequest request) {
        return new AiTextResponse(aiService.summarizeSymptoms(request.symptoms()));
    }

    /** Explains report values in very simple, non-scary English. */
    @PostMapping("/report-explain")
    public ReportExplainResponse reportExplain(@Valid @RequestBody ReportExplainRequest request) {
        return new ReportExplainResponse(aiService.explainReport(request.reportText()));
    }
}

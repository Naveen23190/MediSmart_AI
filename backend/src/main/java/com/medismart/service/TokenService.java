package com.medismart.service;

import java.util.List;

import org.springframework.stereotype.Service;

/**
 * Pure business rules for the queue. No database, no Spring context needed -
 * which makes every rule here trivially unit-testable (see TokenServiceTest).
 */
@Service
public class TokenService {

    /** Tokens start at 1 for every doctor, every day. */
    public static final int FIRST_TOKEN = 1;

    /**
     * Next token to hand out for a doctor's daily queue.
     *
     * @param lastIssuedToken highest token already issued today (null / 0 when the queue is empty)
     * @return the next token number
     */
    public int generateNextToken(Integer lastIssuedToken) {
        if (lastIssuedToken == null || lastIssuedToken < FIRST_TOKEN) {
            return FIRST_TOKEN;
        }
        return lastIssuedToken + 1;
    }

    /**
     * How many patients are still ahead of the given token.
     * Only WAITING tokens with a lower number count.
     */
    public int patientsAhead(int myToken, List<Integer> waitingTokens) {
        if (waitingTokens == null || waitingTokens.isEmpty()) {
            return 0;
        }
        return (int) waitingTokens.stream()
                .filter(token -> token != null && token < myToken)
                .count();
    }

    /**
     * Approximate waiting time. "Your turn in approx X mins".
     *
     * @param patientsAhead        number of patients ahead of this token
     * @param avgMinutesPerPatient average consultation time configured for the hospital
     */
    public int estimateWaitMinutes(int patientsAhead, int avgMinutesPerPatient) {
        if (patientsAhead <= 0) {
            return 0;
        }
        return patientsAhead * Math.max(avgMinutesPerPatient, 1);
    }
}

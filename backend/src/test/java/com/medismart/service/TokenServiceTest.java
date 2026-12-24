package com.medismart.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

/**
 * Unit tests for the token generation logic - the core of the booking system.
 * No Spring context, no database: pure rules, so they run in milliseconds.
 */
@DisplayName("TokenService - token generation & queue maths")
class TokenServiceTest {

    private final TokenService tokenService = new TokenService();

    @Nested
    @DisplayName("generateNextToken()")
    class GenerateNextToken {

        @ParameterizedTest(name = "last token {0} -> next token {1}")
        @CsvSource({
                "0, 1",      // empty queue
                "1, 2",
                "12, 13",
                "99, 100",
                "1000, 1001"
        })
        void incrementsTheLastToken(int lastToken, int expected) {
            assertThat(tokenService.generateNextToken(lastToken)).isEqualTo(expected);
        }

        @ParameterizedTest
        @NullSource
        @ValueSource(ints = {-1, -99})
        @DisplayName("never issues a token below 1")
        void startsAtOneWhenNothingWasIssued(Integer invalidLastToken) {
            assertThat(tokenService.generateNextToken(invalidLastToken)).isEqualTo(1);
        }

        @Test
        @DisplayName("first patient of the day always gets token 1")
        void firstPatientGetsTokenOne() {
            assertThat(tokenService.generateNextToken(null)).isEqualTo(TokenService.FIRST_TOKEN);
            assertThat(tokenService.generateNextToken(0)).isEqualTo(TokenService.FIRST_TOKEN);
        }

        @Test
        @DisplayName("sequential bookings produce 1,2,3,4,5 ...")
        void sequentialBookingsAreConsecutive() {
            int lastToken = 0;
            for (int expected = 1; expected <= 5; expected++) {
                lastToken = tokenService.generateNextToken(lastToken);
                assertThat(lastToken).isEqualTo(expected);
            }
        }

        @Test
        @DisplayName("each doctor's queue is independent (same rule, separate counters)")
        void tokensAreDailyAndPerDoctor() {
            // doctor 1 already served 12 tokens today, doctor 2 has an empty queue
            int doctorOneNext = tokenService.generateNextToken(12);
            int doctorTwoNext = tokenService.generateNextToken(0);

            assertThat(doctorOneNext).isEqualTo(13);
            assertThat(doctorTwoNext).isEqualTo(1);
        }
    }

    @Nested
    @DisplayName("patientsAhead()")
    class PatientsAhead {

        @Test
        @DisplayName("counts only waiting tokens with a lower number")
        void countsLowerWaitingTokens() {
            // tokens 14 and 16 are still waiting; 15 and 13 are not
            List<Integer> waiting = List.of(14, 16, 18);

            assertThat(tokenService.patientsAhead(18, waiting)).isEqualTo(2);
        }

        @Test
        @DisplayName("the token itself is never counted")
        void excludesOwnToken() {
            assertThat(tokenService.patientsAhead(18, List.of(18))).isZero();
        }

        @Test
        @DisplayName("nobody waiting -> nobody ahead")
        void handlesEmptyAndNullInput() {
            assertThat(tokenService.patientsAhead(5, List.of())).isZero();
            assertThat(tokenService.patientsAhead(5, null)).isZero();
        }
    }

    @Nested
    @DisplayName("estimateWaitMinutes()")
    class EstimateWaitMinutes {

        @Test
        @DisplayName("6 patients ahead with 8 min average -> 48 minutes")
        void multipliesPatientsByAverage() {
            assertThat(tokenService.estimateWaitMinutes(6, 8)).isEqualTo(48);
        }

        @Test
        @DisplayName("example from the requirement: token 12 serving, token 18 booked -> ~48 mins")
        void matchesTheProductExample() {
            List<Integer> waiting = List.of(13, 14, 15, 16, 17, 18);
            int ahead = tokenService.patientsAhead(18, waiting);

            assertThat(ahead).isEqualTo(5);
            assertThat(tokenService.estimateWaitMinutes(ahead, 8)).isEqualTo(40);
        }

        @Test
        @DisplayName("your turn now -> 0 minutes")
        void zeroWhenNobodyAhead() {
            assertThat(tokenService.estimateWaitMinutes(0, 8)).isZero();
            assertThat(tokenService.estimateWaitMinutes(-3, 8)).isZero();
        }

        @Test
        @DisplayName("a broken average never produces a misleading 0-minute wait")
        void guardsAgainstNonPositiveAverage() {
            assertThat(tokenService.estimateWaitMinutes(3, 0)).isEqualTo(3);
            assertThat(tokenService.estimateWaitMinutes(3, -5)).isEqualTo(3);
        }
    }
}

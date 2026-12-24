package com.medismart.util;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

/**
 * The amount-in-words string printed on the tax invoice, using the Indian
 * lakh/crore numbering system.
 */
@DisplayName("AmountInWords - invoice amount in words")
class AmountInWordsTest {

    @ParameterizedTest(name = "{0} -> {1}")
    @DisplayName("converts rupee amounts using lakh and crore")
    @CsvSource({
            "500, Five Hundred Rupees Only",
            "1180, One Thousand One Hundred Eighty Rupees Only",
            "118000, One Lakh Eighteen Thousand Rupees Only",
            "10000000, One Crore Rupees Only",
            "1180.50, One Thousand One Hundred Eighty Rupees and Fifty Paise Only"
    })
    void convertsAmounts(BigDecimal amount, String expected) {
        assertThat(AmountInWords.format(amount)).isEqualTo(expected);
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"0", "0.00"})
    @DisplayName("a nil amount reads as Zero Rupees Only")
    void handlesZeroAndNull(BigDecimal amount) {
        assertThat(AmountInWords.format(amount)).isEqualTo("Zero Rupees Only");
    }

    @Test
    @DisplayName("picks the singular Hundred without a trailing zero paise")
    void hundredOnly() {
        assertThat(AmountInWords.format(new BigDecimal("900"))).isEqualTo("Nine Hundred Rupees Only");
    }
}

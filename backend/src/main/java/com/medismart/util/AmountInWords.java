package com.medismart.util;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Converts a rupee amount into words exactly the way an Indian tax invoice prints it,
 * using the lakh/crore numbering system (e.g. {@code 1,18,000 -> One Lakh Eighteen Thousand Rupees Only}).
 */
public final class AmountInWords {

    private AmountInWords() {
    }

    private static final String[] ONES = {
            "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
            "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen",
            "Eighteen", "Nineteen"};
    private static final String[] TENS = {
            "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"};

    /** e.g. {@code 1180.50 -> "One Thousand One Hundred Eighty Rupees and Fifty Paise Only"}. */
    public static String format(BigDecimal amount) {
        if (amount == null) {
            return "Zero Rupees Only";
        }
        BigDecimal rounded = amount.setScale(2, RoundingMode.HALF_UP);
        long rupees = rounded.longValue();
        int paise = rounded.remainder(BigDecimal.ONE).movePointRight(2).abs().intValue();

        if (rupees == 0 && paise == 0) {
            return "Zero Rupees Only";
        }

        StringBuilder words = new StringBuilder();
        if (rupees > 0) {
            words.append(numberToWords(rupees)).append(" Rupees");
        }
        if (paise > 0) {
            if (words.length() > 0) {
                words.append(" and ");
            }
            words.append(numberToWords(paise)).append(" Paise");
        }
        return words.append(" Only").toString();
    }

    private static String numberToWords(long number) {
        if (number == 0) {
            return "Zero";
        }

        StringBuilder result = new StringBuilder();

        long crore = number / 10000000L;
        number %= 10000000L;
        long lakh = number / 100000L;
        number %= 100000L;
        long thousand = number / 1000L;
        number %= 1000L;
        long hundred = number / 100L;
        long rest = number % 100L;

        if (crore > 0) {
            result.append(numberToWords(crore)).append(" Crore ");
        }
        if (lakh > 0) {
            result.append(twoDigits(lakh)).append(" Lakh ");
        }
        if (thousand > 0) {
            result.append(twoDigits(thousand)).append(" Thousand ");
        }
        if (hundred > 0) {
            result.append(ONES[(int) hundred]).append(" Hundred ");
        }
        if (rest > 0) {
            result.append(twoDigits(rest));
        }
        return result.toString().trim().replaceAll("\\s+", " ");
    }

    private static String twoDigits(long number) {
        if (number < 20) {
            return ONES[(int) number];
        }
        long tens = number / 10;
        long ones = number % 10;
        return (TENS[(int) tens] + (ones > 0 ? " " + ONES[(int) ones] : "")).trim();
    }
}

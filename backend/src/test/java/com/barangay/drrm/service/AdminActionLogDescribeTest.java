package com.barangay.drrm.service;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;

class AdminActionLogDescribeTest {

    private static byte[] json(String text) {
        return text.getBytes(StandardCharsets.UTF_8);
    }

    @Test
    void listsWhatWasSentWithReadableNames() {
        String text = AdminActionLogService.describeBody("application/json",
                json("{\"name\":\"Rice 25kg\",\"quantityOnHand\":40,\"notes\":null}"));
        assertThat(text).isEqualTo("name: Rice 25kg; quantity on hand: 40");
    }

    @Test
    void neverLogsSecretsOrFiles() {
        String text = AdminActionLogService.describeBody("application/json",
                json("{\"newPassword\":\"hunter22\",\"validIdFile\":\"data:image/png;base64,AAAA\",\"city\":\"Bacacay\"}"));
        assertThat(text).isEqualTo("city: Bacacay").doesNotContain("hunter22").doesNotContain("base64");
    }

    @Test
    void saysNothingForNonJsonOrEmptyBodies() {
        assertThat(AdminActionLogService.describeBody("multipart/form-data", json("x"))).isEmpty();
        assertThat(AdminActionLogService.describeBody("application/json", new byte[0])).isEmpty();
        assertThat(AdminActionLogService.describeBody("application/json", json("not json"))).isEmpty();
    }
}

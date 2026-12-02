package com.herofactory.order.payment;

import org.springframework.stereotype.Component;

import java.util.UUID;

/** 포트폴리오 데모용 모의 결제. 실제로 결제되지 않으며 항상 승인한다. */
@Component
public class MockPaymentGateway implements PaymentGateway {

    @Override
    public PaymentResult pay(PaymentRequest request) {
        if (request.amount() < 0) {
            return new PaymentResult(false, null, name(), "결제 금액이 올바르지 않습니다.");
        }
        return new PaymentResult(true, "MOCK-" + UUID.randomUUID().toString().substring(0, 18), name(), null);
    }

    @Override
    public String name() {
        return "MOCK";
    }
}

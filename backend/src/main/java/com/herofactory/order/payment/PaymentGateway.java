package com.herofactory.order.payment;

/**
 * 결제 수단 추상화. 지금은 MockPaymentGateway(즉시 승인)만 있고,
 * 나중에 토스페이먼츠 테스트 모드 구현체(TossPaymentGateway)를 추가해 바꿔 끼울 수 있다.
 */
public interface PaymentGateway {

    record PaymentRequest(String orderNo, String orderName, int amount, Long userId) {}

    record PaymentResult(boolean approved, String paymentKey, String method, String failReason) {}

    PaymentResult pay(PaymentRequest request);

    String name();
}

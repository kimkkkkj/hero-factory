package com.herofactory.order;

import com.herofactory.auth.AuthUser;
import com.herofactory.cart.CartController;
import com.herofactory.cart.CartItemRepository;
import com.herofactory.common.exception.ApiException;
import com.herofactory.notification.NotificationService;
import com.herofactory.order.payment.PaymentGateway;
import com.herofactory.product.Product;
import com.herofactory.product.ProductRepository;
import com.herofactory.product.ProductService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepository;
    private final OrderItemRepository itemRepository;
    private final ProductRepository productRepository;
    private final ProductService productService;
    private final CartItemRepository cartRepository;
    private final PaymentGateway paymentGateway;
    private final NotificationService notificationService;

    public record ItemRequest(Long productId, String license, int quantity) {}

    public record CreateRequest(List<ItemRequest> items) {}

    public record OrderLine(Long id, Long productId, String title, String license, int unitPrice, int quantity,
                            String thumbUrl) {}

    public record OrderDto(Long id, String orderNo, int totalAmount, String status, String paymentMethod,
                           LocalDateTime paidAt, LocalDateTime createdAt, List<OrderLine> items) {}

    @Transactional
    public OrderDto create(AuthUser me, CreateRequest req) {
        if (req.items() == null || req.items().isEmpty()) throw ApiException.badRequest("주문할 상품을 선택해 주세요.");
        if (req.items().size() > 30) throw ApiException.badRequest("한 번에 30개까지 주문할 수 있어요.");
        Map<Long, Product> products = productRepository.findAllById(req.items().stream().map(ItemRequest::productId).toList())
                .stream().collect(Collectors.toMap(Product::getId, Function.identity()));
        int total = 0;
        List<Object[]> lines = new ArrayList<>();
        for (ItemRequest it : req.items()) {
            Product p = products.get(it.productId());
            if (p == null || p.getStatus() != Product.Status.ON) throw ApiException.badRequest("판매 중이 아닌 상품이 있어요.");
            if (it.quantity() < 1 || it.quantity() > 10) throw ApiException.badRequest("수량은 1~10개로 선택해 주세요.");
            String license = CartController.validLicense(p, it.license());
            int unit = p.priceFor(Product.License.valueOf(license));
            total += unit * it.quantity();
            lines.add(new Object[]{p, license, unit, it.quantity()});
        }
        String orderNo = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMddHHmmss"))
                + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        Order order = orderRepository.save(new Order(me.id(), orderNo, total));
        for (Object[] l : lines) {
            Product p = (Product) l[0];
            itemRepository.save(new OrderItem(order.getId(), p.getId(), p.getTitle(), (String) l[1], (int) l[2], (int) l[3]));
        }
        return toDto(order);
    }

    /** 모의 결제: PaymentGateway(MOCK)가 승인하면 PAID로 바꾸고 장바구니에서 뺀다. */
    @Transactional
    public OrderDto pay(AuthUser me, Long orderId) {
        Order order = owned(me, orderId);
        if (order.getStatus() != Order.Status.PENDING) throw ApiException.conflict("이미 처리된 주문이에요.");
        List<OrderItem> items = itemRepository.findByOrderId(order.getId());
        var result = paymentGateway.pay(new PaymentGateway.PaymentRequest(order.getOrderNo(),
                items.get(0).getTitle() + (items.size() > 1 ? " 외 " + (items.size() - 1) + "건" : ""),
                order.getTotalAmount(), me.id()));
        if (!result.approved()) {
            throw new ApiException(HttpStatus.PAYMENT_REQUIRED, "PAYMENT_FAILED",
                    result.failReason() == null ? "결제가 승인되지 않았어요." : result.failReason());
        }
        order.setStatus(Order.Status.PAID);
        order.setPaymentMethod(result.method());
        order.setPaymentKey(result.paymentKey());
        order.setPaidAt(LocalDateTime.now());
        Set<Long> productIds = items.stream().map(OrderItem::getProductId).collect(Collectors.toSet());
        productRepository.findAllById(productIds).forEach(p -> p.setSalesCount(p.getSalesCount() + 1));
        cartRepository.deleteByUserIdAndProductIdIn(me.id(), productIds);
        notificationService.notify(me.id(), "ORDER_PAID", "주문(%s) 결제가 완료되었어요. 마이페이지에서 내려받을 수 있어요."
                .formatted(order.getOrderNo()), "/mypage?tab=orders");
        return toDto(order);
    }

    @Transactional
    public OrderDto cancel(AuthUser me, Long orderId) {
        Order order = owned(me, orderId);
        if (order.getStatus() != Order.Status.PENDING) throw ApiException.conflict("결제 전 주문만 취소할 수 있어요.");
        order.setStatus(Order.Status.CANCELLED);
        return toDto(order);
    }

    @Transactional(readOnly = true)
    public List<OrderDto> mine(AuthUser me) {
        List<Order> orders = orderRepository.findByUserIdOrderByCreatedAtDesc(me.id());
        if (orders.isEmpty()) return List.of();
        Map<Long, List<OrderItem>> items = itemRepository.findByOrderIdIn(orders.stream().map(Order::getId).toList())
                .stream().collect(Collectors.groupingBy(OrderItem::getOrderId));
        Map<Long, String> thumbs = thumbsFor(items.values().stream().flatMap(List::stream).toList());
        return orders.stream().map(o -> toDto(o, items.getOrDefault(o.getId(), List.of()), thumbs)).toList();
    }

    @Transactional(readOnly = true)
    public OrderDto get(AuthUser me, Long id) {
        return toDto(owned(me, id));
    }

    private Order owned(AuthUser me, Long id) {
        return orderRepository.findById(id).filter(o -> o.getUserId().equals(me.id()))
                .orElseThrow(() -> ApiException.notFound("주문"));
    }

    private OrderDto toDto(Order o) {
        List<OrderItem> items = itemRepository.findByOrderId(o.getId());
        return toDto(o, items, thumbsFor(items));
    }

    private Map<Long, String> thumbsFor(List<OrderItem> items) {
        return productService.thumbs(productRepository.findAllById(items.stream().map(OrderItem::getProductId).distinct().toList()));
    }

    private OrderDto toDto(Order o, List<OrderItem> items, Map<Long, String> thumbs) {
        return new OrderDto(o.getId(), o.getOrderNo(), o.getTotalAmount(), o.getStatus().name(), o.getPaymentMethod(),
                o.getPaidAt(), o.getCreatedAt(), items.stream().map(i -> new OrderLine(i.getId(), i.getProductId(),
                i.getTitle(), i.getLicense(), i.getUnitPrice(), i.getQuantity(), thumbs.get(i.getProductId()))).toList());
    }
}

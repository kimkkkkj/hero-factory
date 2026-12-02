package com.herofactory.common.config;

import com.herofactory.common.storage.ImageUtil;
import com.herofactory.common.storage.StorageService;
import com.herofactory.notice.Notice;
import com.herofactory.notice.NoticeRepository;
import com.herofactory.product.Product;
import com.herofactory.product.ProductImage;
import com.herofactory.product.ProductImageRepository;
import com.herofactory.product.ProductRepository;
import com.herofactory.user.User;
import com.herofactory.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * 첫 실행 시드: 관리자(ADMIN_EMAIL/ADMIN_PASSWORD), 데모 계정, 공지, 카테고리별 상품 7개(이미지는 코드로 생성).
 * 이미 있으면 건너뛴다.
 */
@Slf4j
@Component
@Order(1)
@RequiredArgsConstructor
public class DataSeeder implements ApplicationRunner {

    private final AppProperties props;
    private final UserRepository userRepository;
    private final NoticeRepository noticeRepository;
    private final ProductRepository productRepository;
    private final ProductImageRepository imageRepository;
    private final StorageService storage;
    private final PasswordEncoder passwordEncoder;

    record SeedProduct(String category, String title, String summary, int price, int listPrice, String badges) {}

    static final List<SeedProduct> PRODUCTS = List.of(
            new SeedProduct("CHARACTER", "픽셀 기사 캐릭터 팩", "검과 방패를 든 32px 기사 캐릭터", 4900, 9900, "BEST,SALE"),
            new SeedProduct("CHARACTER", "숲의 궁수 캐릭터", "초록 망토를 두른 원거리 캐릭터", 3900, 3900, "NEW"),
            new SeedProduct("CHARACTER", "치비 마법사 세트", "귀여운 2등신 마법사 4종", 5500, 7900, "SALE"),
            new SeedProduct("CHARACTER", "다크 판타지 해골 전사", "어두운 던전에 어울리는 언데드 전사", 6900, 6900, "BEST"),
            new SeedProduct("CHARACTER", "카툰 슬라임 몬스터 팩", "색상별 슬라임 6종", 2900, 4900, "SALE,NEW"),
            new SeedProduct("CHARACTER", "로봇 파일럿 캐릭터", "SF 슈팅 게임용 파일럿", 4500, 4500, null),
            new SeedProduct("CHARACTER", "수채화 요정 캐릭터", "부드러운 수채화 톤의 요정", 5900, 5900, "PREMIUM"),

            new SeedProduct("ANIMATION", "기사 걷기·달리기 애니메이션", "8프레임 걷기 + 8프레임 달리기", 6900, 12900, "BEST,SALE"),
            new SeedProduct("ANIMATION", "슬라임 점프 애니메이션", "튀어 오르는 슬라임 8프레임", 2900, 2900, "NEW"),
            new SeedProduct("ANIMATION", "마법 시전 이펙트 애니메이션", "원형 마법진이 퍼지는 이펙트", 4900, 6900, "SALE"),
            new SeedProduct("ANIMATION", "궁수 공격 모션", "활시위를 당겨 쏘는 공격 모션", 3900, 3900, null),
            new SeedProduct("ANIMATION", "고양이 대기 애니메이션", "꼬리를 흔드는 대기 동작", 1900, 1900, "NEW"),
            new SeedProduct("ANIMATION", "보스 몬스터 공격 모션", "대형 보스의 내려찍기 공격", 8900, 8900, "PREMIUM"),
            new SeedProduct("ANIMATION", "코인 회전 애니메이션", "획득 아이템용 코인 회전", 990, 1900, "BEST,SALE"),

            new SeedProduct("UI", "판타지 RPG 버튼 세트", "기본·눌림·비활성 상태 버튼 24종", 3900, 5900, "BEST,SALE"),
            new SeedProduct("UI", "HP/MP 게이지 바 팩", "체력·마나·경험치 게이지", 2500, 2500, "NEW"),
            new SeedProduct("UI", "인벤토리 슬롯 UI", "아이템 슬롯과 등급 테두리", 3500, 3500, null),
            new SeedProduct("UI", "대화창 프레임 세트", "NPC 대화창과 선택지 프레임", 2900, 4500, "SALE"),
            new SeedProduct("UI", "아이템 아이콘 64종", "무기·방어구·소모품 아이콘", 7900, 7900, "PREMIUM"),
            new SeedProduct("UI", "픽셀 메뉴 UI 키트", "타이틀·설정·일시정지 메뉴", 4900, 4900, "NEW"),
            new SeedProduct("UI", "SF 홀로그램 HUD", "미래형 게임용 HUD 요소", 5900, 8900, "SALE"),

            new SeedProduct("SPRITE", "플랫포머 주인공 스프라이트 시트", "4x4 이동·점프·공격 시트", 5900, 9900, "BEST,SALE"),
            new SeedProduct("SPRITE", "몬스터 무리 스프라이트 시트", "잡몹 4종 동작 시트", 4900, 4900, null),
            new SeedProduct("SPRITE", "8방향 이동 스프라이트", "탑다운 8방향 걷기 시트", 6900, 6900, "NEW"),
            new SeedProduct("SPRITE", "타일셋 숲 지형 시트", "잔디·흙·물 경계 타일", 3900, 5900, "SALE"),
            new SeedProduct("SPRITE", "던전 타일 스프라이트", "벽·바닥·함정 타일", 3900, 3900, "BEST"),
            new SeedProduct("SPRITE", "폭발 이펙트 시트", "16프레임 폭발 이펙트", 2900, 2900, "NEW"),
            new SeedProduct("SPRITE", "NPC 마을 주민 시트", "마을 주민 6종 대기·걷기", 5500, 5500, "PREMIUM"),

            new SeedProduct("OBJECT", "생생한 자연 소품 팩", "나무·바위·풀숲 오브젝트", 3900, 6900, "BEST,SALE,NEW"),
            new SeedProduct("OBJECT", "보물상자와 열쇠 오브젝트", "열림·닫힘 상태 보물상자", 1900, 1900, null),
            new SeedProduct("OBJECT", "판타지 무기 오브젝트 세트", "검·도끼·지팡이 12종", 4900, 4900, "BEST"),
            new SeedProduct("OBJECT", "포션 병 오브젝트", "색상별 포션 8종", 1500, 2500, "SALE"),
            new SeedProduct("OBJECT", "던전 소품 세트", "횃불·통·상자·해골 소품", 3500, 3500, "NEW"),
            new SeedProduct("OBJECT", "농장 작물 오브젝트", "성장 단계별 작물 5종", 2900, 2900, null),
            new SeedProduct("OBJECT", "우주선 부품 오브젝트", "조립형 우주선 파츠", 4500, 6500, "PREMIUM,SALE")
    );

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!props.seed().enabled()) return;
        User admin = userRepository.findByEmail(props.admin().email()).orElseGet(() -> {
            User u = new User(props.admin().email(), passwordEncoder.encode(props.admin().password()), "관리자", User.Role.ADMIN);
            log.info("Seed: admin account created ({})", props.admin().email());
            return userRepository.save(u);
        });
        if (userRepository.findByEmail(props.demo().email()).isEmpty()) {
            userRepository.save(new User(props.demo().email(), passwordEncoder.encode(props.demo().password()), "데모회원", User.Role.USER));
            log.info("Seed: demo account created");
        }
        if (noticeRepository.count() == 0) {
            noticeRepository.save(new Notice("히어로팩토리 쇼핑몰 오픈 안내",
                    "상상만 하세요, 나머진 저희가!\nAI로 만든 게임 리소스를 사고팔 수 있는 쇼핑몰이 열렸습니다. 오픈 기념으로 일부 상품을 할인합니다.", true));
            noticeRepository.save(new Notice("포트폴리오 데모 안내",
                    "이 서비스는 포트폴리오 데모입니다. 결제와 구독은 모의 결제로 처리되며 실제로 청구되지 않습니다.", true));
            noticeRepository.save(new Notice("하루 생성 횟수 안내",
                    "일반회원은 하루 %d회, 구독회원은 하루 %d회까지 이미지를 만들 수 있습니다. 실패한 생성은 횟수에서 빠집니다."
                            .formatted(props.limits().freeDaily(), props.limits().subscriberDaily()), false));
            noticeRepository.save(new Notice("판매 등록 기능 안내",
                    "내 작업함의 결과를 상점에 등록할 수 있습니다. 관리자 승인 후 상점에 노출됩니다.", false));
        }
        if (productRepository.count() == 0) {
            seedProducts(admin.getId());
        }
    }

    private void seedProducts(Long sellerId) {
        long t0 = System.currentTimeMillis();
        int i = 0;
        for (SeedProduct sp : PRODUCTS) {
            Product p = new Product(sellerId, sp.title(), Product.Category.valueOf(sp.category()), sp.price(), sp.listPrice(), Product.Status.ON);
            p.setSummary(sp.summary());
            p.setDescription(sp.summary() + ".\n\n히어로팩토리 AI로 생성한 뒤 다듬은 샘플 리소스입니다. "
                    + "PNG 원본(투명 배경 아님)으로 제공되며, 개인 라이선스는 비상업 프로젝트, 상업 라이선스는 판매용 게임에 쓸 수 있습니다.");
            p.setBadges(sp.badges());
            p.setVersion("1." + (i % 3) + ".0");
            p.setReleasedAt(LocalDate.now().minusDays(60 - i));
            p.setViewCount(40 + (i * 37) % 300);
            p.setSalesCount((i * 13) % 40 + (sp.badges() != null && sp.badges().contains("BEST") ? 50 : 0));
            p.setCreatedAt(LocalDateTime.now().minusDays(PRODUCTS.size() - i));
            productRepository.save(p);
            String main = null;
            for (int k = 0; k < 4; k++) {
                byte[] png = ImageUtil.writePng(SeedImageFactory.render(sp.category(), 1000L * (i + 1) + k * 7L, 512));
                String path = storage.save("products", "png", png);
                if (k == 0) {
                    main = path;
                    p.setFileSize("%.1fKB".formatted(png.length / 1024.0));
                }
                imageRepository.save(new ProductImage(p.getId(), path, k));
            }
            p.setFilePath(main);
            i++;
        }
        log.info("Seed: {} products created in {}ms", PRODUCTS.size(), System.currentTimeMillis() - t0);
    }
}

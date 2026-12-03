// nav.js - DevWorKit 글로벌 내비게이션 & 파스텔 틴트 뱃지 엔진
(function () {
    'use strict';

    const HOST_URL = 'https://developerworkkit.github.io';
    const DEFAULT_TITLE = '직장인 업무 치트키 알려드릴까요? | devworkkit';
    const DEFAULT_DESC = '추출/변환/편집... 일일이 검색할 필요 없이 한 번에 해결!';
    const ADSENSE_CLIENT = 'ca-pub-3823705730142714';

    const descriptionEl = document.querySelector('meta[name="description"]');
    const pageTitle = document.title || DEFAULT_TITLE;
    const pageDescription = (descriptionEl && descriptionEl.content) || DEFAULT_DESC;

    // /folder/index.html은 /folder/로 정규화합니다.
    // .html을 사용하는 기존 가이드 URL은 그대로 유지합니다.
    function getDefaultCanonicalUrl() {
        let path = window.location.pathname || '/';

        if (/\/index\.html$/i.test(path)) {
            path = path.replace(/index\.html$/i, '');
        }

        if (path === '/index.html' || path === '') {
            path = '/';
        } else if (!path.endsWith('/') && !/\.[a-z0-9]+$/i.test(path)) {
            path += '/';
        }

        return HOST_URL + path;
    }

    function upsertMeta(attribute, key, content) {
        const selector = `meta[${attribute}="${key}"]`;
        let elements = Array.from(document.head.querySelectorAll(selector));
        let element = elements.shift();

        if (!element) {
            element = document.createElement('meta');
            element.setAttribute(attribute, key);
            document.head.appendChild(element);
        }

        // 같은 속성의 메타 태그가 이미 여러 개라면 하나만 유지합니다.
        elements.forEach(duplicate => duplicate.remove());

        element.setAttribute('content', content);
    }

    function upsertCanonical() {
        const canonicalElements = Array.from(
            document.head.querySelectorAll('link[rel="canonical"]')
        );

        let canonical = canonicalElements.shift();

        if (!canonical) {
            canonical = document.createElement('link');
            canonical.rel = 'canonical';
            document.head.appendChild(canonical);
        }

        // Canonical은 nav.js에서 계산한 페이지 정규 URL 하나로 통일합니다.
        canonical.href = getDefaultCanonicalUrl();

        // 기존 HTML이나 다른 스크립트가 추가한 중복 canonical을 제거합니다.
        canonicalElements.forEach(duplicate => duplicate.remove());
    }

    function addCommonHeadElements() {
        if (!document.head.querySelector('link[rel="icon"]')) {
            const icon = document.createElement('link');
            icon.rel = 'icon';
            icon.href = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ctext y='.9em' font-size='90'%3E%F0%9F%9B%A0%EF%B8%8F%3C/text%3E%3C/svg%3E";
            document.head.appendChild(icon);
        }

        const canonicalUrl = getDefaultCanonicalUrl();

        upsertMeta('property', 'og:type', 'website');
        upsertMeta('property', 'og:url', canonicalUrl);
        upsertMeta('property', 'og:site_name', 'DevWorKit');
        upsertMeta('property', 'og:title', pageTitle);
        upsertMeta('property', 'og:description', pageDescription);
        upsertMeta('property', 'og:image', HOST_URL + '/og-image.png');
        upsertMeta('property', 'og:image:width', '1200');
        upsertMeta('property', 'og:image:height', '630');

        upsertMeta('name', 'twitter:card', 'summary_large_image');
        upsertMeta('name', 'twitter:title', pageTitle);
        upsertMeta('name', 'twitter:description', pageDescription);
        upsertMeta('name', 'twitter:image', HOST_URL + '/og-image.png');

        upsertCanonical();

        const hasNavCss = Array.from(
            document.querySelectorAll('link[rel="stylesheet"]')
        ).some(link => {
            try {
                return new URL(link.href, window.location.href).pathname === '/nav.css';
            } catch (_) {
                return false;
            }
        });

        if (!hasNavCss) {
            const css = document.createElement('link');
            css.rel = 'stylesheet';
            css.href = '/nav.css';
            document.head.appendChild(css);
        }
    }

    addCommonHeadElements();

    // AdSense 로더: 각 페이지에 이미 있으면 중복으로 삽입하지 않습니다.
    if (window.location.hostname === 'developerworkkit.github.io' && !document.querySelector('meta[name="dwk-offline-input"]') && !document.querySelector('meta[name="robots"][content*="noindex"]') && !document.querySelector('script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]')) {
        const adScript = document.createElement('script');
        adScript.async = true;
        adScript.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + ADSENSE_CLIENT;
        adScript.crossOrigin = 'anonymous';
        document.head.appendChild(adScript);
    }

    // 17개 전체 도구 데이터베이스
    const NAV_BASE = ''; // Same-origin links also work in local and staging previews.
    const TOOLS_DATA = [
        { name: '문자열 추출기', tag: 'STRGET', url: `${NAV_BASE}/strget/`, keywords: '정규식 이메일 전화번호 regex extract' },
        { name: '글자수 & 바이트 계산기', tag: 'COUNTER', url: `${NAV_BASE}/counter/`, keywords: 'byte length 한글 euckr utf8' },
        { name: '텍스트 & 코드 비교기', tag: 'STRCMP', url: `${NAV_BASE}/strcmp/`, keywords: 'diff 문자열 차이점 비교 대조 code compare' },
        { name: '마크다운 실시간 에디터', tag: 'MARKDOWN', url: `${NAV_BASE}/markdown/`, keywords: 'latex mermaid katex checklist editor' },
        { name: '폴더 구조 엑셀 변환기', tag: 'FSEE', url: `${NAV_BASE}/fsee/`, keywords: 'tree folder directory zip excel 스프레드시트' },
        { name: 'Base64 & URL 변환기', tag: 'CODER', url: `${NAV_BASE}/coder/`, keywords: '인코딩 디코딩 encoding decoding uri html entity' },
        { name: '코드 뷰티파이어 & 뷰어', tag: 'BEAUTIFY', url: `${NAV_BASE}/beautify/`, keywords: 'html css javascript js powershell ps1 파워쉘 formatter 정렬 압축' },
        { name: 'JSON 포맷터 & 검사기', tag: 'JSON', url: `${NAV_BASE}/json/`, keywords: 'formatter validator json format parse 구문오류' },
        { name: '타임스탬프 변환기', tag: 'TIME', url: `${NAV_BASE}/time/`, keywords: 'unix timestamp epoch kst utc 시간 날짜 date' },
        { name: 'UUID & 해시 생성기', tag: 'HASH', url: `${NAV_BASE}/hash/`, keywords: 'sha256 sha512 md5 암호화 식별자 unique id' },
        { name: 'QR 코드 생성기', tag: 'QR', url: `${NAV_BASE}/qr/`, keywords: 'qr code 큐알코드 생성기 generator svg png' },
        { name: '크론탭 주기 생성기', tag: 'CRON', url: `${NAV_BASE}/cron/`, keywords: 'crontab linux 스케줄러 expression 정기작업' },
        { name: '웹 색상 스튜디오', tag: 'COLOR', url: `${NAV_BASE}/color/`, keywords: 'contrast wcag 명도대비 대비비 palette 색상표' },
        {name:"SHA-256 목록 비교",tag:"SHA-256",url:"/checksum-compare/",keywords:"체크섬 무결성 목록 비교 sha256sum 백업 복사"},
        {name:"CSV·TSV 변환",tag:"TABLE-CONVERT",url:"/table-convert/",keywords:"CSV TSV 표 변환 스프레드시트 탭 comma delimited"},
        {name:"IPv4 서브넷 계산기",tag:"SUBNET",url:"/subnet/",keywords:"IPv4 CIDR subnet 네트워크 IP 서브넷 마스크 호스트"},
        {name:"백업 시간·여유 공간 계산기",tag:"BACKUP-ESTIMATE",url:"/backup-estimate/",keywords:"백업 시간 저장 공간 전송 용량 GB GiB Mbps"},
        {name:"목록 정리",tag:"LIST-CLEANUP",url:"/list-cleanup/",keywords:"목록 정리 중복 제거 빈 줄 정렬 trim deduplicate"},
        {name:"MAC 주소 변환",tag:"MAC-ADDRESS",url:"/mac-address/",keywords:"MAC 주소 하드웨어 주소 변환 이더넷 network address"},
        {name:"Windows 파일명 변경 미리보기",tag:"RENAME-PREVIEW",url:"/rename-preview/",keywords:"파일명 변경 미리보기 중복 예약어 rename windows collision"},
        {name:"로그 수준 요약",tag:"LOG-REVIEW",url:"/log-review/",keywords:"로그 분석 log error warn debug trace fatal 정보 오류 장애"},
        {name:"Windows 오류 코드 읽기",tag:"WINDOWS-ERROR",url:"/windows-error/",keywords:"Windows 오류 코드 Win32 HRESULT hex 0x80070005 access denied"},
    ];

    const navHTML = `
    <header class="dwk-global-nav">
        <div class="nav-left">
            <a href="${NAV_BASE}/" class="nav-brand">
                <span class="dwk-logo-badge">DWK</span>
                <span class="dwk-brand-text">DevWorKit</span>
            </a>

            <nav class="nav-menu" aria-label="주 메뉴">
                <div class="nav-dropdown" id="dropdown-tools">
                    <button class="nav-dropbtn" aria-expanded="false" aria-controls="dropdown-tools-menu" onclick="toggleMobileNav(event, 'dropdown-tools')">웹 도구 ▾</button>
                    <div class="nav-dropdown-content nav-tools-menu" id="dropdown-tools-menu">
                        <a href="/tools/">웹 도구 전체 보기 (17개)</a>
                        <div class="nav-group-title">텍스트 / 문서</div><a href="${NAV_BASE}/strget/">문자열 추출기 (STRGET)</a>
                        <a href="${NAV_BASE}/counter/">글자수 & 바이트 계산기 (COUNTER)</a>
                        <a href="${NAV_BASE}/strcmp/">텍스트 & 코드 비교기 (STRCMP)</a>
                        <a href="${NAV_BASE}/markdown/">마크다운 실시간 에디터 (MARKDOWN)</a>
                        <div class="nav-group-title">개발 / 데이터</div><a href="${NAV_BASE}/fsee/">폴더 구조 엑셀 변환기 (FSEE)</a>
                        <a href="${NAV_BASE}/coder/">Base64 & URL 변환기 (CODER)</a>
                        <a href="${NAV_BASE}/beautify/">코드 뷰티파이어 & 뷰어 (BEAUTIFY)</a>
                        <a href="${NAV_BASE}/json/">JSON 포맷터 & 검사기 (JSON)</a>
                        <div class="nav-group-title">시스템 / 디자인</div><a href="${NAV_BASE}/time/">타임스탬프 변환기 (TIME)</a>
                        <a href="${NAV_BASE}/hash/">UUID & 해시 생성기 (HASH)</a>
                        <a href="${NAV_BASE}/qr/">QR 코드 생성기 (QR)</a>
                        <a href="${NAV_BASE}/cron/">크론탭 주기 생성기 (CRON)</a>
                        <a href="${NAV_BASE}/color/">웹 색상 스튜디오 (COLOR)</a>
                    </div>
                </div>
                <div class="nav-dropdown" id="dropdown-workspace">
                    <button class="nav-dropbtn" aria-expanded="false" aria-controls="dropdown-workspace-menu" onclick="toggleMobileNav(event, 'dropdown-workspace')">작업 공간 ▾</button>
                    <div class="nav-dropdown-content" id="dropdown-workspace-menu">
                        <a href="/programs/">Windows 프로그램</a>
                        <a href="/automation/">업무 자동화</a>
                        <a href="/guide/">기술 문서</a>
                        <a href="/changelog/">변경 이력</a>
                        <a href="/about/">소개 및 문의</a>
                        <a href="/privacy/">개인정보처리방침</a>
                    </div>
                </div>
            </nav>
        </div>

        <div class="nav-right">
            <div class="nav-search-wrapper" id="nav-search-container">
                <input type="text" id="gnb-search-input" class="gnb-search-input" placeholder="검색..." aria-label="도구와 프로그램 검색" oninput="handleGnbSearch(this.value)" onfocus="handleGnbFocus()" autocomplete="off">
                <span class="gnb-search-icon">🔍</span>
                <div class="gnb-search-results" id="gnb-search-results"></div>
            </div>

            <button id="theme-toggle-btn" class="theme-toggle-btn" onclick="toggleTheme()" title="다크/라이트 모드 전환" aria-label="다크/라이트 모드 전환">🌙</button>
            <a href="/programs/" class="nav-link-sub">프로그램</a>
            <a href="${NAV_BASE}/guide/" class="nav-link-sub">가이드</a>
            <a href="${NAV_BASE}/" class="nav-hub-btn">홈</a>
        </div>
    </header>`;

    const footerHTML = `
    <footer class="dwk-global-footer">
        <div class="dwk-footer-links">
            <a href="${NAV_BASE}/about/">서비스 소개 및 문의</a>
            <a href="/programs/">프로그램</a>
            <a href="/changelog/">변경 이력</a>
            <a href="${NAV_BASE}/privacy/">개인정보처리방침</a>
            <a href="https://github.com/developerworkkit/developerworkkit.github.io" target="_blank" rel="noopener">GitHub</a>
        </div>
        <div class="dwk-footer-copy">
            © DevWorKit — IT Workbench
        </div>
    </footer>`;

    if (!document.querySelector('.dwk-global-nav')) {
        document.body.insertAdjacentHTML('afterbegin', navHTML);
    }

    // 다크모드 초기화 및 토글
    function updateToggleBtnIcon() {
        const button = document.getElementById('theme-toggle-btn');
        if (!button) return;

        const isDark = document.documentElement.classList.contains('dark-theme');
        button.textContent = isDark ? '☀️' : '🌙';
    }

    function initTheme() {
        let savedTheme = 'light';

        try {
            savedTheme = localStorage.getItem('dwk_theme') || 'light';
        } catch (_) {
            // 저장소 접근이 차단된 환경에서는 기본 라이트 테마를 사용합니다.
        }

        document.documentElement.classList.toggle('dark-theme', savedTheme === 'dark');
        updateToggleBtnIcon();
    }

    window.toggleTheme = function () {
        const isDark = document.documentElement.classList.toggle('dark-theme');

        try {
            localStorage.setItem('dwk_theme', isDark ? 'dark' : 'light');
        } catch (_) {
            // 저장소 접근이 차단되어도 현재 페이지의 테마 전환은 동작합니다.
        }

        updateToggleBtnIcon();
        applyBadgeColors();
    };

    // 메인 허브 및 가이드 페이지 뱃지 색상 동기화
    function applyBadgeColors() {
        const textTools = ['STRGET', 'COUNTER', 'STRCMP', 'MARKDOWN'];
        const dataTools = ['FSEE', 'CODER', 'BEAUTIFY', 'JSON'];
        const utilTools = ['TIME', 'HASH', 'QR', 'CRON', 'COLOR'];

        document.querySelectorAll('.card-badge, .logo-badge, .tool-badge, .badge').forEach(badge => {
            const text = badge.innerText.trim().toUpperCase();

            badge.style.borderRadius = '4px';
            badge.style.fontWeight = '800';
            badge.style.padding = '2px 7px';
            badge.style.fontSize = '11.5px';
            badge.style.letterSpacing = '-0.2px';

            if (textTools.includes(text)) {
                badge.style.backgroundColor = '#e0f2fe';
                badge.style.color = '#0369a1';
                badge.style.border = '1px solid #bae6fd';
            } else if (dataTools.includes(text)) {
                badge.style.backgroundColor = '#ede9fe';
                badge.style.color = '#6d28d9';
                badge.style.border = '1px solid #ddd6fe';
            } else if (utilTools.includes(text)) {
                badge.style.backgroundColor = '#ccfbf1';
                badge.style.color = '#0f766e';
                badge.style.border = '1px solid #99f6e4';
            } else {
                badge.style.backgroundColor = '#f1f5f9';
                badge.style.color = '#475569';
                badge.style.border = '1px solid #cbd5e1';
            }
        });
    }

    // 푸터 렌더링
    function renderFooter() {
        const targetContainer = document.getElementById('dwk-footer');

        if (targetContainer) {
            targetContainer.innerHTML = footerHTML;
        } else if (!document.querySelector('.dwk-global-footer')) {
            document.body.insertAdjacentHTML('beforeend', footerHTML);
        }
    }

    function initializePage() {
        initTheme();
        applyBadgeColors();
        renderFooter();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializePage, { once: true });
    } else {
        initializePage();
    }

    // GNB 검색
    window.handleGnbFocus = function () {
        const input = document.getElementById('gnb-search-input');
        const results = document.getElementById('gnb-search-results');

        if (input && results && input.value.trim().length > 0) {
            results.style.display = 'block';
        }
    };

    window.handleGnbSearch = function (query) {
        const searchTerm = String(query || '').trim().toLowerCase();
        const resultsBox = document.getElementById('gnb-search-results');

        if (!resultsBox) return;

        if (!searchTerm) {
            resultsBox.innerHTML = '';
            resultsBox.style.display = 'none';
            return;
        }

        const filtered = [...TOOLS_DATA,
            {name:"Windows 프로그램",tag:"DESKTOP",url:"/programs/",keywords:"PC 진단 백업 복원 Windows ISO"},
            {name:"PC Diagnostics",tag:"WINDOWS",url:"/programs/pc-diagnostics/",keywords:"시스템 진단 성능 점검 메모리 디스크 유지보수"},
            {name:"PC Migration",tag:"WINDOWS",url:"/programs/pc-migration/",keywords:"PC 교체 이전 파일 백업 복원"},
            {name:"Windows Toolkit",tag:"WINDOWS",url:"/programs/windows-toolkit/",keywords:"윈도우 전원 설정 개인 설정 원복"},
            {name:"Image Builder",tag:"WINDOWS",url:"/programs/image-builder/",keywords:"Windows ISO WIM 이미지 디스크 DISM"},
            {name:"업무 자동화",tag:"WORKFLOW",url:"/automation/",keywords:"자동화 실무 작업"},
            {name:"기술 문서",tag:"GUIDE",url:"/guide/",keywords:"사용법 가이드"}
        ].filter(tool =>
            tool.name.toLowerCase().includes(searchTerm) ||
            tool.tag.toLowerCase().includes(searchTerm) ||
            tool.keywords.toLowerCase().includes(searchTerm)
        );

        if (filtered.length === 0) {
            resultsBox.innerHTML = '<div style="padding:12px;color:#94a3b8;font-size:12px;text-align:center;">검색 결과가 없습니다.</div>';
        } else {
            resultsBox.innerHTML = filtered.map(tool => `
                <a href="${tool.url}">
                    <span>${tool.name}</span>
                    <span class="gnb-result-tag">${tool.tag}</span>
                </a>`).join('');
        }

        resultsBox.style.display = 'block';
    };

    // 모바일 메뉴 토글
    window.toggleMobileNav = function (event, dropdownId) {

        event.preventDefault();
        event.stopPropagation();

        const target = document.getElementById(dropdownId);
        if (!target) return;

        const wasActive = target.classList.contains('active');

        document.querySelectorAll('.nav-dropdown').forEach(dropdown => {
            dropdown.classList.remove('active');
            dropdown.querySelector('.nav-dropbtn')?.setAttribute('aria-expanded', 'false');
        });

        if (!wasActive) {
            target.classList.add('active');
            target.querySelector('.nav-dropbtn')?.setAttribute('aria-expanded', 'true');
        }
    };

    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        document.querySelectorAll('.nav-dropdown.active').forEach(dropdown => {
            dropdown.classList.remove('active');
            const button = dropdown.querySelector('.nav-dropbtn');
            button?.setAttribute('aria-expanded', 'false');
            if (dropdown.contains(document.activeElement)) button?.focus();
        });
        const results = document.getElementById('gnb-search-results');
        if (results) results.style.display = 'none';
    });

    // 메뉴 및 검색 결과 외부 클릭 시 닫기
    document.addEventListener('click', function (event) {
        const target = event.target;

        if (!(target instanceof Element)) return;

        if (!target.closest('.nav-dropdown')) {
            document.querySelectorAll('.nav-dropdown').forEach(dropdown => {
                dropdown.classList.remove('active');
            dropdown.querySelector('.nav-dropbtn')?.setAttribute('aria-expanded', 'false');
            });
        }

        if (!target.closest('#nav-search-container')) {
            const resultsBox = document.getElementById('gnb-search-results');

            if (resultsBox) {
                resultsBox.style.display = 'none';
            }
        }
    });
})();
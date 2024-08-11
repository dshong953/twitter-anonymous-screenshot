chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    if (request.type === "drawArea") {
        drawArea(request.mode);
    } else if (request.type === "cropArea") {
        cropArea(request.area, request.imageUri);
    } else if (request.type === "hideReset") {
        if (request.profile != null) {
            PROFILE_SEL = request.profile;
            setHideReset(PROFILE_SEL);
        }
        if (request.media != null) {
            MEDIA_SEL = request.media;
            setHideReset(MEDIA_SEL);
        }
    } else if (request.type === "eraserEvent") {
        setEraserEvent(request.sel, request.mode);
    } else if (request.type === "resetElems") {
        resetElems(request.b_update);
    } else if (request.type === "hideMy") {
        setHideMy(request.b_show, request.mode);
    } else if (request.type === "scrollMsg") {
        scrollMsg();
    } else if (request.type === "scrollMsgReset") {
        scrollMsgReset();
    }
    sendResponse();
});

let PROFILE_SEL = null;
let MEDIA_SEL = null;

function setHideReset(sel) {
    let profile;
    if (typeof(sel) == "string") {
        profile = document.querySelectorAll(sel);
    } else {
        profile = [sel];
    }

    for (let i = 0; i < profile.length; i++) {
        profile[i].style.removeProperty("filter");

        let ch_a = profile[i].querySelector("a");
        if (ch_a != null) ch_a.style.removeProperty("filter");
        let cl_a = profile[i].closest("a");
        if (cl_a != null) cl_a.style.removeProperty("filter");

        let imgs = profile[i].querySelectorAll("img, svg");
        if (profile[i].tagName == 'IMG') imgs = [profile[i]]; // 디스코드
        let b_pImg = false; // 프로필 사진 여부
        if (imgs.length != 0) {
            if (imgs[0].previousSibling != null && imgs[0].previousSibling.classList.contains("r-4gszlv")) {
                b_pImg = true;
                imgs[0].previousSibling.style.removeProperty("background");
                imgs[0].previousSibling.style.backgroundImage = "url('" + imgs[0].src + "')";
            } else {
                for (let j = 0; j < imgs.length; j++) {
                    imgs[j].style.removeProperty("opacity");
                    imgs[j].parentElement.style.removeProperty("background");
                }
            }
        }
        let text = profile[i].querySelector(".css-bfa6kz, a[role='link'].css-1qaijid"); // .css-1qaijid - 블루스카이
        if (text != null) {
            text.style.removeProperty("background");
            text.style.color = text.color_back;
            text.style.removeProperty("textShadow");
            let spans = text.querySelectorAll("span, img");
            for (let i = 0; i < spans.length; i++) {
                if (spans[i] != null) spans[i].style.removeProperty("opacity");
            }
        } else if (!b_pImg) {
            profile[i].style.removeProperty("opacity");
            profile[i].parentElement.style.removeProperty("background");
        }
    }
}

function setEraserEvent(sel, mode) {
    function eraserEvent() {
        let eraserCount = Number(this.getAttribute("erasercount"));
        this.setAttribute("erasercount", eraserCount + 1);
        if (eraserCount > 50) {
            setHideReset(this);
            this.removeAttribute("erasercount");
            this.removeEventListener("mousemove", eraserEvent);
            if (mode === "DC") {
                this.closest("div[class^='imageWrapper']").querySelector("a").style.display = "block";
            }
        }
    }
    let profile = document.querySelectorAll(sel);
    for (let i = 0; i < profile.length; i++) {
        if (mode === "DC") {
            let $aTag = profile[i].closest("div[class^='imageWrapper']").querySelector("a");
            if ($aTag) {
                if ($aTag.tagName == "A") {
                    $aTag.style.display = "none"; // a 태그가 영역을 덮어서 인식 안되는 문제가 있어서 숨김
                }
            }
        }

        profile[i].removeEventListener("mousemove", eraserEvent);
        profile[i].addEventListener("mousemove", eraserEvent);
        profile[i].addEventListener("mouseout", function() {
            setTimeout(() => {
                this.removeAttribute("erasercount");
            }, 5000);
        });
    }
}

function setHideMy(b_show, mode) {
    const display = b_show ? "" : "none";
    // 본인 특정 정보 가리기
    const reply = document.querySelector("main .r-notknq[role='progressbar']");
    if (reply != null && reply.nextElementSibling != null) reply.nextElementSibling.style.display = display;
    const add_ano = document.querySelector("main a[href='/compose/tweet']");
    if (add_ano != null) add_ano.style.display = display;
    const acc_swit = document.querySelector("[data-testid='SideNav_AccountSwitcher_Button']");
    if (acc_swit != null) acc_swit.style.display = display;
    const compl = document.querySelector("[role='complementary'] .css-1dbjc4n:nth-child(2)");
    if (compl != null && !b_dm) compl.style.visibility = b_show ? "visible" : "hidden";

    if (mode === "TW_DM") {
        const dm_list = document.querySelector("section[aria-labelledby='root-header'] [aria-labelledby^='accessible-list']");
        if (dm_list != null) dm_list.style.visibility = b_show ? "visible" : "hidden";
    } else if (mode === "DC") {
        const profile = document.querySelector("div[class^='avatarWrapper']")
        if (profile != null) profile.style.visibility = b_show ? "visible" : "hidden";
    } else if (mode === "BS") {
        const profile = document.querySelector(".r-1w88a7h [data-testid='userAvatarImage']")
        if (profile != null) profile.style.visibility = b_show ? "visible" : "hidden";
    }

}

let B_DRAW = false; // 영역 설정 시작
let B_DRAW_START = false; // 첫 클릭 후
let DRAW_ELEM = null; // 영역 요소

function drawArea(mode) {
    B_DRAW = true;
    DRAW_ELEM = document.querySelector("#draw_area");

    const BORDER = 4;
    let sel = "article";

    if (mode === "TW_DM") {
        sel = "section[aria-labelledby='detail-header'] [data-testid='cellInnerDiv']";
    } else if (mode === "DC") {
        sel = "li[id^='chat']";
    } else if (mode === "BS") {
        sel = ".r-1o74513 > div > [role='link']";
    }
    let targets = document.querySelectorAll(sel);

    // 블루스카이 디엠은 구조상 선택자를 못써서 별도 처리
    if (mode === "BS_DM") {
        const targetElement = document.querySelector('[data-word-wrap="1"]');
        if (targetElement) {
            // 5번의 부모를 탐색
            let parentElement = targetElement;
            for (let i = 0; i < 6; i++) {
                parentElement = parentElement.parentElement;
                if (!parentElement) break;
            }

            // 형제 요소들 선택
            if (parentElement) {
                targets = Array.from(parentElement.children).filter(child => child !== targetElement);
            }
        }
    }

    for (let i = 0; i < targets.length; i++) {
        targets[i].addEventListener("mouseover", mouseover);
    }

    // 스크롤 제거
    let html = document.querySelector(mode.indexOf("BS") < 0 ? "html" : "body");
    let width = document.documentElement.clientWidth;
    html.style.overflow = "hidden";
    if (mode.indexOf("BS") < 0) html.style.width = width + "px";

    // 블루스카이는 width가 고정이라, 스크롤 만큼의 간격을 영역 크기에 적용해야함
    let offset = 0;
    if (mode === "BS") {
        offset = document.documentElement.clientWidth - width;
    } else if (mode === "BS_DM") {
        const $dmArea = targets[0].parentElement.parentElement;
        const area_width = $dmArea.clientWidth;
        $dmArea.style.overflow = "hidden";
        offset = $dmArea.clientWidth - area_width;
        $dmArea.style.overflow = "scroll";
    }

    let elem_area = targets[0].getBoundingClientRect();
    if (DRAW_ELEM == null) {
        DRAW_ELEM = document.createElement("div");
        DRAW_ELEM.id = "draw_area";
        DRAW_ELEM.style.position = "fixed";
        DRAW_ELEM.style.border = BORDER + "px dashed rgba(255,0,0,0.5)";
        document.body.appendChild(DRAW_ELEM);

        DRAW_ELEM.style.top = elem_area.top + "px";
        DRAW_ELEM.style.left = (elem_area.left - offset) + "px";
        DRAW_ELEM.style.width = (elem_area.width - offset) - BORDER + "px";
        DRAW_ELEM.style.height = elem_area.height - BORDER + "px";
    }

    function mouseover(e) {
        elem_area = this.getBoundingClientRect();
        const viewportHeight = window.innerHeight; // 현재 화면의 높이

        if (DRAW_ELEM != null) {
            if (B_DRAW_START) {
                DRAW_ELEM.style.width = elem_area.width - BORDER + "px";
                DRAW_ELEM.style.height = elem_area.top + elem_area.height - DRAW_ELEM.style.top.replace("px", "") - BORDER + "px"
            } else {
                DRAW_ELEM.style.top = elem_area.top + "px";
                DRAW_ELEM.style.left = (elem_area.left - offset) + "px";
                DRAW_ELEM.style.width = (elem_area.width - offset) - BORDER + "px";
                DRAW_ELEM.style.height = elem_area.height - BORDER + "px";
            }

            // 화면을 벗어나는 부분 자르기
            const drawElemRect = DRAW_ELEM.getBoundingClientRect();
            const drawElemBottom = drawElemRect.bottom;
            if (drawElemBottom > viewportHeight) {
                const newHeight = viewportHeight - drawElemRect.top - BORDER;
                DRAW_ELEM.style.height = newHeight + "px";
            }
        }
    }

    function click(e) {
        e.preventDefault();
        if (B_DRAW_START) {
            drawEnd(mode);
            setTimeout(() =>
                chrome.runtime.sendMessage({ type: "end", area: DRAW_ELEM.getBoundingClientRect() }, function() {
                    setTimeout(() => resetElems(), 500);
                }), 100);
        } else {
            B_DRAW_START = true;
            DRAW_ELEM.style.border = BORDER + "px dashed rgba(0,255,0,0.5)";

            DRAW_ELEM.addEventListener("mousemove", function(e) {
                this.style.height = e.offsetY - BORDER - 1 + "px";
            });
        }
    }

    DRAW_ELEM.addEventListener("click", click);

    function drawEnd(mode) {
        B_DRAW_START = false;
        if (DRAW_ELEM != null) DRAW_ELEM.style.border = "0px";
        let targets = document.querySelectorAll(mode !== "BS" ? "article" : "section[aria-labelledby='detail-header'] [data-testid='cellInnerDiv']");
        for (let i = 0; i < targets.length; i++) {
            targets[i].removeEventListener("mouseover", mouseover, false);
        }

        // 스크롤 복구
        let html = document.querySelector(mode.indexOf("BS") < 0 ? "html" : "body");
        html.style.removeProperty("overflow");
        html.style.removeProperty("width");
        if (mode.indexOf("BS") > -1) document.documentElement.style.removeProperty("width");
    }

    window.addEventListener("contextmenu", function(e) {
        if (B_DRAW) {
            e.preventDefault();
            B_DRAW = false;
        }
    });
    window.addEventListener("mousedown", function(e) {
        if (B_DRAW && e.which == 3) {
            drawEnd(mode);
            resetElems();
        }
    });
}

function resetElems(b_update) {
    if (!b_update) {
        if (DRAW_ELEM != null) {
            document.body.removeChild(DRAW_ELEM);
            DRAW_ELEM = null;
        }
        if (PROFILE_SEL != null) setHideReset(PROFILE_SEL);
        if (MEDIA_SEL != null) setHideReset(MEDIA_SEL);
    }
    setHideMy(true);
}

function cropArea(area, imageUri) {
    let canvas = document.createElement("canvas");
    var image = new Image();
    image.onload = function() {
        canvas.width = area.width;
        canvas.height = area.height;
        var context = canvas.getContext("2d");
        context.drawImage(image,
            area.left, area.top,
            area.width, area.height,
            0, 0,
            area.width, area.height
        );
        var croppedDataUrl = canvas.toDataURL("image/png");

        chrome.runtime.sendMessage({ type: "newTab", url: croppedDataUrl });
    }
    image.src = imageUri;
}

let SCROLL_Y = null;

function scrollCheck() {
    let offset = window.scrollY - SCROLL_Y;
    // console.log(offset);
    if (offset >= 2500) {
        chrome.runtime.sendMessage({ type: "toastMsg", msg: "일부 스크롤 범위에만 적용됩니다." });
        window.removeEventListener("scroll", scrollCheck);
    }
}

function scrollMsg() {
    SCROLL_Y = window.scrollY;
    window.addEventListener("scroll", scrollCheck);
}

function scrollMsgReset() {
    window.removeEventListener("scroll", scrollCheck);
}
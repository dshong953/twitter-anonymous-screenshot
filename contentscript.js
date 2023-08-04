chrome.runtime.onMessage.addListener(function (request, sender, sendResponse) {
    if (request.type === "drawArea") {
        drawArea(request.b_dm, request.b_discord, request.b_bsky);
    } else if (request.type === "cropArea") {
        cropArea(request.area, request.imageUri);
    } else if (request.type === "hideReset") {
        if (request.profile != null) {
            g_profile_sel = request.profile;
            setHideReset(g_profile_sel);
        }
        if (request.media != null) {
            g_media_sel = request.media;
            setHideReset(g_media_sel);
        }
    } else if (request.type === "eraserEvent") {
        setEraserEvent(request.sel, request.b_discord, request.b_bsky);
    } else if (request.type === "resetElems") {
        resetElems(request.b_update);
    } else if (request.type === "hideMy") {
        setHideMy(request.b_show, request.b_dm, request.b_discord, request.b_bsky);
    } else if (request.type === "hideCircle") {
        setHideCircle(request.b_show);
    } else if (request.type === "scrollMsg") {
        scrollMsg();
    } else if (request.type === "scrollMsgReset") {
        scrollMsgReset();
    }
    sendResponse();
});

let g_profile_sel = null;
let g_media_sel = null;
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
        if (profile[i].tagName == 'IMG') imgs = [profile[i]];   // 디스코드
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

function setEraserEvent(sel, b_discord) {
    function eraserEvent() {
        let eraserCount = Number(this.getAttribute("erasercount"));
        this.setAttribute("erasercount", eraserCount + 1);
        if (eraserCount > 50) {
            setHideReset(this);
            this.removeAttribute("erasercount");
            this.removeEventListener("mousemove", eraserEvent);
            if (b_discord) this.parentElement.previousSibling.style.display = "block";
        }
    }
    let profile = document.querySelectorAll(sel);
    for (let i = 0; i < profile.length; i++) {
        if (b_discord) {
            let prev = profile[i].parentElement.previousSibling;
            if (prev) {
                if (prev.tagName == "A") {
                    prev.style.display = "none";    // a 태그가 영역을 덮어서 인식 안되는 문제가 있어서 숨김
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

function setHideMy(b_show, b_dm, b_discord, b_bsky) {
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

    if (b_dm) {
        const dm_list = document.querySelector("section[aria-labelledby='root-header'] [aria-labelledby^='accessible-list']");
        if (dm_list != null) dm_list.style.visibility = b_show ? "visible" : "hidden";
    } else if (b_discord) {
        const profile = document.querySelector("div[class^='avatarWrapper']")
        if (profile != null) profile.style.visibility = b_show ? "visible" : "hidden";
    } else if (b_bsky) {
        const profile = document.querySelector(".r-1w88a7h [data-testid='userAvatarImage']")
        if (profile != null) profile.style.visibility = b_show ? "visible" : "hidden";
    }
    
}

function setHideCircle(b_show) {
    const display = b_show ? "" : "none";
    const circles = document.querySelectorAll("article .r-16eto9q");
    for (let i = 0; i < circles.length; i++) {
        circles[i].closest("div[data-testid='cellInnerDiv']").style.display = display;
    }
}

let g_bDraw = false;        // 영역 설정 시작
let g_bDrawStart = false;   // 첫 클릭 후
let g_draw_elem = null;     // 영역 요소

let scrollY = 0;
function drawArea(b_dm, b_discord, b_bsky) {
    g_bDraw = true;
    g_draw_elem = document.querySelector("#draw_area");

    const BORDER = 4;
    let sel = "article";
    if (b_dm) {
        sel = "section[aria-labelledby='detail-header'] [data-testid='cellInnerDiv']";
    } else if (b_discord) {
        sel = "li[id^='chat']";
    } else if (b_bsky) {
        sel = "[role='link']";
    }
    
    let targets = document.querySelectorAll(sel);
    for (let i = 0; i < targets.length; i++) {
        targets[i].addEventListener("mouseover", mouseover);
    }

    let elem_area = targets[0].getBoundingClientRect();
    if (g_draw_elem == null) {
        g_draw_elem = document.createElement("div");
        g_draw_elem.id = "draw_area";
        g_draw_elem.style.position = "fixed";
        g_draw_elem.style.border = BORDER + "px dashed rgba(255,0,0,0.5)";
        document.body.appendChild(g_draw_elem);

        g_draw_elem.style.top = elem_area.top + "px";
        g_draw_elem.style.left = elem_area.left + "px";
        g_draw_elem.style.width = elem_area.width - BORDER + "px";
        g_draw_elem.style.height = elem_area.height - BORDER + "px";
    }

    function mouseover(e) {
        elem_area = this.getBoundingClientRect();

        if (g_draw_elem != null) {
            if (g_bDrawStart) {
                g_draw_elem.style.width = elem_area.width - BORDER + "px";
                g_draw_elem.style.height = elem_area.top + elem_area.height - g_draw_elem.style.top.replace("px", "") - BORDER + "px"
            } else {
                g_draw_elem.style.top = elem_area.top + "px";
                g_draw_elem.style.left = elem_area.left + "px";
                g_draw_elem.style.width = elem_area.width - BORDER + "px";
                g_draw_elem.style.height = elem_area.height - BORDER + "px";
            }
        }
    }

    function click(e) {
        e.preventDefault();
        if (g_bDrawStart) {
            drawEnd(b_dm);
            setTimeout(() =>
                chrome.runtime.sendMessage({ type: "end", area: g_draw_elem.getBoundingClientRect() }, function () {
                    setTimeout(() => resetElems(), 500);
                })
            , 100);
        } else {
            g_bDrawStart = true;
            g_draw_elem.style.border = BORDER + "px dashed rgba(0,255,0,0.5)";

            g_draw_elem.addEventListener("mousemove", function(e) {
                this.style.height = e.offsetY-BORDER-1 + "px";
            });

            if (!b_dm) {
                let html = document.querySelector("html");
                let width = html.clientWidth;
                html.style.overflow = "hidden";
                html.style.width = width + "px";
            }
        }
    }

    g_draw_elem.addEventListener("click", click);

    function drawEnd(b_dm) {
        g_bDrawStart = false;
        if (g_draw_elem != null) g_draw_elem.style.border = "0px";
        let targets = document.querySelectorAll(!b_dm ? "article" : "section[aria-labelledby='detail-header'] [data-testid='cellInnerDiv']");
        for (let i = 0; i < targets.length; i++) {
            targets[i].removeEventListener("mouseover", mouseover, false);
        }
        if (!b_dm) {
            document.querySelector("html").style.removeProperty("overflow");
            document.querySelector("html").style.removeProperty("width");
        }
    }

    window.addEventListener("contextmenu", function(e){
        if (g_bDraw) {
            e.preventDefault();
            g_bDraw = false;
        }
    });
    window.addEventListener("mousedown", function(e) {
        if (g_bDraw && e.which == 3) {
            drawEnd(b_dm);
            resetElems();
        }
    });
}
function resetElems(b_update) {
    if (!b_update) {
        if (g_draw_elem != null) {
            document.body.removeChild(g_draw_elem);
            g_draw_elem = null;
        }
        if (g_profile_sel != null) setHideReset(g_profile_sel);
        if (g_media_sel != null) setHideReset(g_media_sel);
    }
    setHideMy(true);
}

function cropArea(area, imageUri) {
    let g_canvas = document.createElement("canvas");
    var image = new Image();
    image.onload = function () {
        g_canvas.width = area.width;
        g_canvas.height = area.height;
        var context = g_canvas.getContext("2d");
        context.drawImage(image,
            area.left, area.top,
            area.width, area.height,
            0, 0,
            area.width, area.height
        );
        var croppedDataUrl = g_canvas.toDataURL("image/png");

        chrome.runtime.sendMessage({type: "newTab", url: croppedDataUrl});
    }
    image.src = imageUri;
}

let g_scrollY = null;
function scrollCheck() {
    let offset = window.pageYOffset - g_scrollY;
    // console.log(offset);
    if (offset >= 2500) {
        chrome.runtime.sendMessage({ type: "toastMsg", msg: "일부 스크롤 범위에만 적용됩니다." });
        window.removeEventListener("scroll", scrollCheck);
    }
}
function scrollMsg() {
    g_scrollY = window.pageYOffset;
    window.addEventListener("scroll", scrollCheck);
}
function scrollMsgReset() {
    window.removeEventListener("scroll", scrollCheck);
}
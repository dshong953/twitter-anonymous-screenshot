chrome.runtime.connect({ name: "popup" });

let MODE = "TW"; // 트위터
let TAB_ID = '';

// 기능 활성화 URL 구분
chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    const url = tabs[0].url;
    if (url.indexOf("x.com") > -1) {
        profile_options = document.querySelectorAll("[name$='_option']");
        for (let i = 0; i < profile_options.length; i++) {
            profile_options[i].disabled = false;
        }
        document.querySelector("#crop_checkbox").disabled = false;
        document.querySelector("#my_checkbox").disabled = false;

        if (url.indexOf("messages") > -1) {
            MODE = "TW_DM"; // 디엠
            document.querySelector("#media_color_av_checkbox").disabled = false;
        }
    } else if (url.indexOf("discord.com/channels") > -1) {
        profile_options = document.querySelectorAll("[name$='_option']");
        for (let i = 0; i < profile_options.length; i++) {
            profile_options[i].disabled = false;
        }
        document.querySelector("#profile_color").parentElement.style.display = "none";

        document.querySelector("#crop_checkbox").disabled = false;
        document.querySelector("#my_checkbox").disabled = false;

        MODE = "DC"; // 디스코드
    } else if (url.indexOf("bsky.app") > -1) {
        profile_options = document.querySelectorAll("[name$='_option']");
        for (let i = 0; i < profile_options.length; i++) {
            profile_options[i].disabled = false;
        }
        document.querySelector("#media_color").parentElement.style.display = "none";
        document.querySelector("#profile_color_av_checkbox").style.display = "none";
        document.querySelector("#profile_color_av_checkbox").nextSibling.style.display = "none";

        document.querySelector("#crop_checkbox").disabled = false;
        document.querySelector("#my_checkbox").disabled = false;

        MODE = "BS"; // 블루스카이

        if (url.indexOf("messages") > -1) {
            MODE = "BS_DM"; // 디엠
            document.querySelector("#media_color_av_checkbox").disabled = false;
        }
    }

    TAB_ID = tabs[0].id;

    setHideProfile();
    setHideMedia();
    chrome.tabs.sendMessage(TAB_ID, { type: "hideMy", b_show: !this.checked, mode: MODE });
});

/* 숨기기 처리 */
function setHideBlur(sel, px) {
    let profile = document.querySelectorAll(sel);
    for (let i = 0; i < profile.length; i++) {
        profile[i].style.filter = "blur(" + px + "px)";

        // bsky rt info
        const el = profile[i].querySelector("a");
        if (el) {
            profile[i].style.removeProperty("filter");
            el.style.filter = "blur(" + px + "px)";
        }
    }
}

function setHideColor(sel, color, b_tp, b_av) {
    function getAverageRGB(imgEl) {
        var blockSize = 5, // only visit every 5 pixels
            defaultRGB = { r: 0, g: 0, b: 0 }, // for non-supporting envs
            canvas = document.createElement('canvas'),
            context = canvas.getContext && canvas.getContext('2d'),
            data, width, height,
            i = -4,
            length,
            rgb = { r: 0, g: 0, b: 0 },
            count = 0;

        if (!context) {
            return defaultRGB;
        }

        height = canvas.height = imgEl.naturalHeight || imgEl.offsetHeight || imgEl.height;
        width = canvas.width = imgEl.naturalWidth || imgEl.offsetWidth || imgEl.width;

        try {
            context.drawImage(imgEl, 0, 0);
            data = context.getImageData(0, 0, width, height);
        } catch (e) {
            return defaultRGB;
        }

        length = data.data.length;

        while ((i += blockSize * 4) < length) {
            ++count;
            rgb.r += data.data[i];
            rgb.g += data.data[i + 1];
            rgb.b += data.data[i + 2];
        }

        // ~~ used to floor values
        rgb.r = ~~(rgb.r / count);
        rgb.g = ~~(rgb.g / count);
        rgb.b = ~~(rgb.b / count);

        return rgb;
    }

    let profile = document.querySelectorAll(sel);
    for (let i = 0; i < profile.length; i++) {
        let imgs = profile[i].querySelectorAll("img, svg");
        if (profile[i].tagName == 'IMG') imgs = [profile[i]]; // 디스코드
        let b_pImg = false;
        if (imgs.length != 0) {
            if (imgs[0].previousSibling != null && imgs[0].previousSibling.classList.contains("r-4gszlv")) {
                b_pImg = true; // 프로필 사진, 미디어
                let p_color = color;
                imgs[0].crossOrigin = "Anonymous";
                if (b_av) {
                    let avColor = getAverageRGB(imgs[0]);
                    p_color = "rgb(" + avColor.r + "," + avColor.g + "," + avColor.b + ")";
                }
                if (!b_tp) {
                    imgs[0].previousSibling.style.background = p_color;
                } else {
                    if (b_av) {
                        imgs[0].previousSibling.style.background = p_color;
                    } else {
                        imgs[0].previousSibling.style.removeProperty("background");
                    }
                }
            } else { // 이모지
                for (let j = 0; j < imgs.length; j++) {
                    imgs[j].style.opacity = 0;
                    if (!b_tp) {
                        imgs[j].parentElement.style.background = color;
                    } else {
                        imgs[j].parentElement.style.removeProperty("background");
                    }
                }
            }
        }

        let text = profile[i].querySelector(".css-bfa6kz, a[role='link'].css-1qaijid"); // .css-1qaijid - 블루스카이
        if (text != null) {
            if (!b_tp) {
                text.style.background = color;
                text.color_back = text.style.color;
                text.style.color = "transparent";
                text.style.textShadow = "0 0 0 " + color;
            } else {
                text.style.removeProperty("background");
            }
            let spans = text.querySelectorAll("span, img");
            for (let i = 0; i < spans.length; i++) {
                if (spans[i] != null) spans[i].style.opacity = 0;
            }
        } else if (!b_pImg) { // 프로필 아닌 미디어
            profile[i].style.opacity = 0;
            if (!b_tp) {
                let p_color = color;
                profile[i].crossOrigin = "Anonymous";
                if (b_av) {
                    let avColor = getAverageRGB(profile[i]);
                    p_color = "rgb(" + avColor.r + "," + avColor.g + "," + avColor.b + ")";
                }
                profile[i].parentElement.style.background = p_color;
            } else {
                profile[i].parentElement.style.removeProperty("background");
            }
        }
    }
}

let PROFILE_SEL =
    "article .r-zl2h9q div.r-dnmrzs .r-poiln3" + "," + // 프로필 문구
    "article .r-rs99b7 .r-1awozwy div.r-dnmrzs .r-poiln3" + "," + // 인용 리트윗 프로필 문구
    "article span[data-testid='socialContext'] > span > span" + "," + // 리트윗, 마음 문구
    "article span[data-testid='socialContext'] > span > img" + "," + // 리트윗, 마음 이모지
    "article .r-xoduu5 a" + "," + // 멘션
    "article .r-xoduu5 a[dir='ltr']" + "," + // 언급 멘션(@)
    "article [data-testid^='UserAvatar-Container']"; // 프로필 사진
function setHideProfile(op, b_mod) {
    let func = null;

    if (MODE === "TW_DM") {
        PROFILE_SEL =
            "section[aria-labelledby='root-header'] .r-1pi2tsx a" + "," // 목록 프로필 사진
            +
            "section[aria-labelledby='detail-header'] .r-1pi2tsx .r-ggadg3 a" + "," // 대화창 프로필 사진
            +
            "section[aria-labelledby='root-header'] div.r-dnmrzs > div" + "," // 목록 프로필
            +
            "section[aria-labelledby='detail-header'] [data-testid='DM_Conversation_Avatar']" + "," // 대화창 최상단 프로필 사진
            +
            "section[aria-labelledby='detail-header'] .r-1iusvr4 .r-poiln3"; // 대화창 최상단
    } else if (MODE === "DC") {
        PROFILE_SEL = "span[id^='message-username'] span, img[class^='avatar'], .mention, img[class^='replyAvatar'], span[class^='username']";
    } else if (MODE.indexOf("BS") > -1) {
        PROFILE_SEL =
            ".r-184en5c a.css-1jxf684" + "," // 프로필 문구
            +
            ".r-ry3cjt [role='link'] [data-testid='userAvatarImage']" + "," // 프로필 사진
            +
            ".r-8br3cv" + "," // Search탭 프로필
            +
            ".r-1otgn73 .r-1iln25a" + "," // 디엠 프로필
            +
            ".r-417010[data-testid='userAvatarImage'], svg[data-testid='userAvatarFallback'], .r-13awgt0 > .r-1iln25a" // Noti탭 프로필
    }

    let args = [PROFILE_SEL];

    let blur_range = document.querySelector("#profile_blur_range");
    let blur_px = document.querySelector("#profile_blur_px");

    let color_picker = document.querySelector("#profile_color_picker");
    let color_tp_chk = document.querySelector("#profile_color_tp_checkbox");
    let color_av_chk = document.querySelector("#profile_color_av_checkbox");

    if (!b_mod) { // 수정만 할 땐 초기화 안하기
        chrome.tabs.sendMessage(TAB_ID, { type: "hideReset", profile: PROFILE_SEL });

        blur_range.disabled = true;
        blur_px.style.removeProperty("font-weight");
        color_picker.disabled = true;
        color_tp_chk.disabled = true;
        color_av_chk.disabled = true;
    }

    if (op === "blur") {

        blur_range.disabled = false;
        blur_px.style.fontWeight = "bold";

        func = setHideBlur;
        let px = blur_range.value;
        args.push(px);

    } else if (op === "color") {

        color_picker.disabled = false;
        color_tp_chk.disabled = false;
        if (MODE !== "TW_DM") color_av_chk.disabled = false;
        func = setHideColor;
        args.push(color_picker.value);
        args.push(color_tp_chk.checked);
        args.push(color_av_chk.checked);
    } else {
        return;
    }
    chrome.scripting.executeScript({
        target: { tabId: TAB_ID },
        function: func,
        args: args
    });

    chrome.tabs.sendMessage(TAB_ID, { type: "eraserEvent", sel: PROFILE_SEL, mode: MODE });
}

let MEDIA_SEL =
    "article [data-testid='tweetPhoto']" + "," +
    "article [data-testid='videoPlayer']" + "," +
    "article [data-testid='previewInterstitial']" + "," +
    "article [data-testid='card.layoutSmall.media']" + "," +
    "article [data-testid='card.layoutLarge.media']";

function setHideMedia(op, b_mod) {
    let func = null;

    if (MODE === "TW_DM") {
        MEDIA_SEL = MEDIA_SEL.replace(/article/gi, "section[aria-labelledby='detail-header']");
        MEDIA_SEL += "," + "section[aria-labelledby='detail-header'] [data-testid='image']";
    } else if (MODE === "DC") {
        MEDIA_SEL = "div[aria-describedby^='uid_'] img,video";
    } else if (MODE === "BS") {
        MEDIA_SEL = "[data-expoimage='true']";
    }

    let args = [MEDIA_SEL];

    let blur_range = document.querySelector("#media_blur_range");
    let blur_px = document.querySelector("#media_blur_px");

    let color_picker = document.querySelector("#media_color_picker");
    let color_tp_chk = document.querySelector("#media_color_tp_checkbox");
    let color_av_chk = document.querySelector("#media_color_av_checkbox");

    if (!b_mod) { // 수정만 할 땐 초기화 안하기
        chrome.tabs.sendMessage(TAB_ID, { type: "hideReset", media: MEDIA_SEL });

        blur_range.disabled = true;
        blur_px.style.removeProperty("font-weight");
        color_picker.disabled = true;
        color_tp_chk.disabled = true;
        color_av_chk.disabled = true;
    }

    if (op === "blur") {

        blur_range.disabled = false;
        blur_px.style.fontWeight = "bold";

        func = setHideBlur;
        let px = blur_range.value;
        args.push(px);

    } else if (op === "color") {

        color_picker.disabled = false;
        color_tp_chk.disabled = false;
        if (MODE !== "TW_DM") color_av_chk.disabled = false;
        func = setHideColor;
        args.push(color_picker.value);
        args.push(color_tp_chk.checked);
        args.push(color_av_chk.checked);

    } else {
        return;
    }
    chrome.scripting.executeScript({
        target: { tabId: TAB_ID },
        function: func,
        args: args
    });

    chrome.tabs.sendMessage(TAB_ID, { type: "eraserEvent", sel: MEDIA_SEL, mode: MODE });
}
/* 숨기기 처리 END */

/* UI 이벤트 */
let profile_options = document.querySelectorAll("[name='profile_option']");
for (let i = 0; i < profile_options.length; i++) {
    profile_options[i].addEventListener("click", function() {
        document.querySelector("#profile_color_tp_checkbox").checked = false;
        document.querySelector("#profile_color_av_checkbox").checked = false;

        let op = profile_options[i].id.split("_")[1];
        setHideProfile(op);

        if (this.id.indexOf("none") < 0 && this.checked) {
            chrome.tabs.sendMessage(TAB_ID, { type: "scrollMsg" });
            document.querySelector("#profile_eraser_noti").style.display = "block";
        } else {
            chrome.tabs.sendMessage(TAB_ID, { type: "scrollMsgReset" });
            document.querySelector("#profile_eraser_noti").style.display = "none";
        }
    });
}

document.querySelector("#profile_blur_range").addEventListener("input", function() {
    document.querySelector("#profile_blur_px").innerText = this.value;
    setHideProfile("blur", true);
});

document.querySelector("#profile_color_picker").addEventListener("input", function() {
    setHideProfile("color", true);
});

document.querySelector("#profile_color_tp_checkbox").addEventListener("change", function() {
    setHideProfile("color", true);
    document.querySelector("#profile_color_picker").disabled = this.checked;
});

document.querySelector("#profile_color_av_checkbox").addEventListener("change", function() {
    setHideProfile("color", true);
});
// 프로필 숨기기 END

let media_options = document.querySelectorAll("[name='media_option']");
for (let i = 0; i < profile_options.length; i++) {
    media_options[i].addEventListener("click", function() {
        document.querySelector("#media_color_tp_checkbox").checked = false;
        document.querySelector("#media_color_av_checkbox").checked = false;

        let op = profile_options[i].id.split("_")[1];
        setHideMedia(op);

        if (this.id.indexOf("none") < 0 && this.checked) {
            chrome.tabs.sendMessage(TAB_ID, { type: "scrollMsg" });
            document.querySelector("#media_eraser_noti").style.display = "block";
        } else {
            chrome.tabs.sendMessage(TAB_ID, { type: "scrollMsgReset" });
            document.querySelector("#media_eraser_noti").style.display = "none";
        }
    });
}

document.querySelector("#media_blur_range").addEventListener("input", function() {
    document.querySelector("#media_blur_px").innerText = this.value;
    setHideMedia("blur", true);
});

document.querySelector("#media_color_picker").addEventListener("input", function() {
    setHideMedia("color", true);
});

document.querySelector("#media_color_tp_checkbox").addEventListener("change", function() {
    setHideMedia("color", true);
    document.querySelector("#media_color_picker").disabled = this.checked;
    document.querySelector("#media_color_av_checkbox").disabled = this.checked;
});

document.querySelector("#media_color_av_checkbox").addEventListener("change", function() {
    setHideMedia("color", true);
    document.querySelector("#media_color_picker").disabled = this.checked;
    document.querySelector("#media_color_tp_checkbox").disabled = this.checked;
});
// 미디어 숨기기 END

document.querySelector("#my_checkbox").addEventListener("change", function() {
    chrome.tabs.sendMessage(TAB_ID, { type: "hideMy", b_show: !this.checked, mode: MODE });
});

/* 캡쳐 처리 */
document.querySelector("#capture_button").addEventListener("click", function() {
    let crop_checkbox = document.querySelector("#crop_checkbox");
    if (!crop_checkbox.disabled && crop_checkbox.checked) {
        chrome.runtime.sendMessage({ type: "toastMsg", msg: "시작, 마지막 트윗을 순서대로 클릭하세요.\n(화면에 보이지 않는 영역은 캡쳐되지 않습니다.)\n* 전체화면 - [F11]\n* 취소 - [마우스 오른쪽 클릭]\n" });
        chrome.tabs.sendMessage(TAB_ID, { type: "drawArea", mode: MODE });
    } else {
        chrome.tabs.captureVisibleTab(null, { format: "png" }, function(imageUri) {
            chrome.runtime.sendMessage({ type: "newTab", url: imageUri }, function() {
                chrome.tabs.sendMessage(TAB_ID, { type: "hideReset", profile: PROFILE_SEL, media: MEDIA_SEL });
                chrome.tabs.sendMessage(TAB_ID, { type: "hideMy", b_show: !this.checked, mode: MODE });
            });
        });
    }
});
/* UI 이벤트 END */
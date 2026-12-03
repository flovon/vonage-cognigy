"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onMessagesError = exports.onMessagesSuccess = exports.sendMessagesAPINode = void 0;
const extension_tools_1 = require("@cognigy/extension-tools");
const axios_1 = require("axios");
const jwtHelper_1 = require("../helpers/jwtHelper");
// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────
function parseJSON(value) {
    if (value === null || value === undefined) {
        return null;
    }
    if (typeof value === "object") {
        return value;
    }
    if (typeof value === "string") {
        const t = value.trim();
        if (!t || t === "[]" || t === "{}") {
            return null;
        }
        try {
            return JSON.parse(t);
        }
        catch (_a) {
            return null;
        }
    }
    return null;
}
function parseSuggestions(raw, max) {
    const arr = parseJSON(raw);
    if (!Array.isArray(arr) || arr.length === 0) {
        return undefined;
    }
    return arr.slice(0, max);
}
function buildPayload(config) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p;
    const { channelType } = config;
    if (channelType === "sms") {
        return {
            channel: "sms",
            message_type: "text",
            from: (_a = config.smsFrom) !== null && _a !== void 0 ? _a : "",
            text: (_b = config.smsText) !== null && _b !== void 0 ? _b : ""
        };
    }
    const agentId = channelType === "rcs-text" ? config.rcsTextAgentId :
        channelType === "rcs-image" ? config.rcsImageAgentId :
            channelType === "rcs-video" ? config.rcsVideoAgentId :
                channelType === "rcs-file" ? config.rcsFileAgentId :
                    channelType === "rcs-card" ? config.rcsCardAgentId :
                        /* rcs-carousel */ config.rcsCarouselAgentId;
    const base = { channel: "rcs", from: agentId !== null && agentId !== void 0 ? agentId : "" };
    switch (channelType) {
        case "rcs-text": {
            const sugg = parseSuggestions(config.textSuggestions, 11);
            return Object.assign(Object.assign(Object.assign({}, base), { message_type: "text", text: (_c = config.textContent) !== null && _c !== void 0 ? _c : "" }), (sugg ? { suggestions: sugg } : {}));
        }
        case "rcs-image":
            return Object.assign(Object.assign({}, base), { message_type: "image", image: { url: (_d = config.imageUrl) !== null && _d !== void 0 ? _d : "" } });
        case "rcs-video":
            return Object.assign(Object.assign({}, base), { message_type: "video", video: { url: (_e = config.videoUrl) !== null && _e !== void 0 ? _e : "" } });
        case "rcs-file":
            return Object.assign(Object.assign({}, base), { message_type: "file", file: { url: (_f = config.fileUrl) !== null && _f !== void 0 ? _f : "" } });
        case "rcs-card": {
            const sugg = parseSuggestions(config.cardSuggestions, 4);
            const card = {
                title: (_g = config.cardTitle) !== null && _g !== void 0 ? _g : "",
                text: (_h = config.cardText) !== null && _h !== void 0 ? _h : "",
                media_url: (_j = config.cardMediaUrl) !== null && _j !== void 0 ? _j : ""
            };
            if (config.cardOrientation !== "HORIZONTAL") {
                card.media_height = (_k = config.cardMediaHeight) !== null && _k !== void 0 ? _k : "MEDIUM";
            }
            if (config.cardMediaDescription) {
                card.media_description = config.cardMediaDescription;
            }
            if (config.cardThumbnailUrl) {
                card.thumbnail_url = config.cardThumbnailUrl;
            }
            if (sugg) {
                card.suggestions = sugg;
            }
            const rcsOpts = {
                card_orientation: (_l = config.cardOrientation) !== null && _l !== void 0 ? _l : "VERTICAL"
            };
            if (config.cardOrientation === "HORIZONTAL") {
                rcsOpts.image_alignment = (_m = config.cardImageAlignment) !== null && _m !== void 0 ? _m : "LEFT";
            }
            return Object.assign(Object.assign({}, base), { message_type: "card", card, rcs: rcsOpts });
        }
        case "rcs-carousel": {
            const cards = (_o = parseJSON(config.carouselCards)) !== null && _o !== void 0 ? _o : [];
            const sugg = parseSuggestions(config.carouselSuggestions, 11);
            return Object.assign(Object.assign(Object.assign({}, base), { message_type: "carousel", carousel: { cards }, rcs: { card_width: (_p = config.carouselCardWidth) !== null && _p !== void 0 ? _p : "MEDIUM" } }), (sugg ? { suggestions: sugg } : {}));
        }
        default:
            return Object.assign(Object.assign({}, base), { message_type: "text", text: "" });
    }
}
// ─────────────────────────────────────────────────────────────────────────────
// Node descriptor
// ─────────────────────────────────────────────────────────────────────────────
exports.sendMessagesAPINode = (0, extension_tools_1.createNodeDescriptor)({
    type: "sendMessagesAPI",
    defaultLabel: "Send Message",
    summary: "Sends an SMS or RCS message (text, image, video, file, card, carousel) via Vonage Messages API",
    fields: [
        // ── Core ──────────────────────────────────────────────────────────────
        {
            key: "connection",
            label: "Vonage Connection",
            type: "connection",
            params: { connectionType: "vonageJWT", required: true }
        },
        {
            key: "channelType",
            label: "Channel & Message Type",
            type: "select",
            defaultValue: "sms",
            params: {
                required: true,
                options: [
                    { label: "SMS", value: "sms" },
                    { label: "RCS — Text (+ Quick Replies)", value: "rcs-text" },
                    { label: "RCS — Image", value: "rcs-image" },
                    { label: "RCS — Video", value: "rcs-video" },
                    { label: "RCS — File / Document", value: "rcs-file" },
                    { label: "RCS — Rich Card (Standalone)", value: "rcs-card" },
                    { label: "RCS — Carousel", value: "rcs-carousel" }
                ]
            }
        },
        {
            key: "to",
            label: "To (E.164 number)",
            description: "Recipient phone number including country code, e.g. 49151234567",
            type: "cognigyText",
            defaultValue: "49151234567",
            params: { required: true }
        },
        // ── SMS ───────────────────────────────────────────────────────────────
        {
            key: "smsFrom",
            label: "From (Sender ID or Number)",
            description: "Alphanumeric sender ID (e.g. MyBrand) or E.164 number",
            type: "cognigyText",
            defaultValue: "Vonage",
            condition: { key: "channelType", value: "sms" }
        },
        {
            key: "smsText",
            label: "Message Text",
            type: "cognigyText",
            condition: { key: "channelType", value: "sms" }
        },
        // ── RCS Text ──────────────────────────────────────────────────────────
        {
            key: "rcsTextAgentId",
            label: "RCS Agent ID (From)",
            description: "Alphanumeric Sender ID registered in Vonage dashboard",
            type: "cognigyText",
            params: { required: true },
            condition: { key: "channelType", value: "rcs-text" }
        },
        {
            key: "textContent",
            label: "Message Text",
            description: "Plain text body (max 3072 characters)",
            type: "cognigyText",
            condition: { key: "channelType", value: "rcs-text" }
        },
        {
            key: "textSuggestions",
            label: "Quick Reply Suggestions (up to 11)",
            description: "JSON array — types: reply | open_url | dial | view_location | share_location | create_calendar_event",
            type: "json",
            defaultValue: [
                { type: "reply", text: "Yes", postback_data: "yes" },
                { type: "reply", text: "No", postback_data: "no" },
                { type: "open_url", text: "Visit Website", postback_data: "open_url",
                    url: "https://example.com", description: "Our website" }
            ],
            condition: { key: "channelType", value: "rcs-text" }
        },
        // ── RCS Image ─────────────────────────────────────────────────────────
        {
            key: "rcsImageAgentId",
            label: "RCS Agent ID (From)",
            description: "Alphanumeric Sender ID registered in Vonage dashboard",
            type: "cognigyText",
            params: { required: true },
            condition: { key: "channelType", value: "rcs-image" }
        },
        {
            key: "imageUrl",
            label: "Image URL",
            description: "Publicly accessible URL (jpg / png / gif)",
            type: "cognigyText",
            condition: { key: "channelType", value: "rcs-image" }
        },
        // ── RCS Video ─────────────────────────────────────────────────────────
        {
            key: "rcsVideoAgentId",
            label: "RCS Agent ID (From)",
            description: "Alphanumeric Sender ID registered in Vonage dashboard",
            type: "cognigyText",
            params: { required: true },
            condition: { key: "channelType", value: "rcs-video" }
        },
        {
            key: "videoUrl",
            label: "Video URL",
            description: "Publicly accessible URL (mp4, H.264 + AAC required)",
            type: "cognigyText",
            condition: { key: "channelType", value: "rcs-video" }
        },
        // ── RCS File ──────────────────────────────────────────────────────────
        {
            key: "rcsFileAgentId",
            label: "RCS Agent ID (From)",
            description: "Alphanumeric Sender ID registered in Vonage dashboard",
            type: "cognigyText",
            params: { required: true },
            condition: { key: "channelType", value: "rcs-file" }
        },
        {
            key: "fileUrl",
            label: "File URL",
            description: "Publicly accessible URL (pdf, docx, etc.)",
            type: "cognigyText",
            condition: { key: "channelType", value: "rcs-file" }
        },
        // ── RCS Card ──────────────────────────────────────────────────────────
        {
            key: "rcsCardAgentId",
            label: "RCS Agent ID (From)",
            description: "Alphanumeric Sender ID registered in Vonage dashboard",
            type: "cognigyText",
            params: { required: true },
            condition: { key: "channelType", value: "rcs-card" }
        },
        {
            key: "cardTitle",
            label: "Card Title",
            description: "Title displayed on the card header (max 200 characters)",
            type: "cognigyText",
            condition: { key: "channelType", value: "rcs-card" }
        },
        {
            key: "cardText",
            label: "Card Body Text",
            description: "Description text shown on the card body (max 2000 characters)",
            type: "cognigyText",
            condition: { key: "channelType", value: "rcs-card" }
        },
        {
            key: "cardMediaUrl",
            label: "Card Media URL",
            description: "Publicly accessible URL for the card image, video, or PDF",
            type: "cognigyText",
            condition: { key: "channelType", value: "rcs-card" }
        },
        {
            key: "cardOrientation",
            label: "Card Orientation",
            type: "select",
            defaultValue: "VERTICAL",
            params: {
                options: [
                    { label: "Vertical", value: "VERTICAL" },
                    { label: "Horizontal", value: "HORIZONTAL" }
                ]
            },
            condition: { key: "channelType", value: "rcs-card" }
        },
        {
            key: "cardMediaHeight",
            label: "Media Height (Vertical only)",
            type: "select",
            defaultValue: "MEDIUM",
            description: "Required for VERTICAL orientation",
            params: {
                options: [
                    { label: "Short", value: "SHORT" },
                    { label: "Medium", value: "MEDIUM" },
                    { label: "Tall", value: "TALL" }
                ]
            },
            condition: { key: "channelType", value: "rcs-card" }
        },
        {
            key: "cardImageAlignment",
            label: "Image Alignment (Horizontal only)",
            type: "select",
            defaultValue: "LEFT",
            params: {
                options: [
                    { label: "Left", value: "LEFT" },
                    { label: "Right", value: "RIGHT" }
                ]
            },
            condition: { key: "channelType", value: "rcs-card" }
        },
        {
            key: "cardThumbnailUrl",
            label: "Thumbnail URL (optional)",
            type: "cognigyText",
            defaultValue: "",
            condition: { key: "channelType", value: "rcs-card" }
        },
        {
            key: "cardMediaDescription",
            label: "Media Alt Text (accessibility)",
            type: "cognigyText",
            defaultValue: "",
            condition: { key: "channelType", value: "rcs-card" }
        },
        {
            key: "cardSuggestions",
            label: "Card Suggestions (up to 4)",
            description: "Up to 4 suggestion objects: reply, open_url, dial, view_location, share_location, create_calendar_event",
            type: "json",
            defaultValue: [
                { type: "reply", text: "Select", postback_data: "select_card" },
                { type: "open_url", text: "Learn More", postback_data: "learn_more",
                    url: "https://example.com", description: "More information" },
                { type: "dial", text: "Call Us", postback_data: "call_us",
                    phone_number: "+491234567890" }
            ],
            condition: { key: "channelType", value: "rcs-card" }
        },
        // ── RCS Carousel ──────────────────────────────────────────────────────
        {
            key: "rcsCarouselAgentId",
            label: "RCS Agent ID (From)",
            description: "Alphanumeric Sender ID registered in Vonage dashboard",
            type: "cognigyText",
            params: { required: true },
            condition: { key: "channelType", value: "rcs-carousel" }
        },
        {
            key: "carouselCardWidth",
            label: "Card Width",
            type: "select",
            defaultValue: "MEDIUM",
            params: {
                options: [
                    { label: "Small", value: "SMALL" },
                    { label: "Medium", value: "MEDIUM" }
                ]
            },
            condition: { key: "channelType", value: "rcs-carousel" }
        },
        {
            key: "carouselCards",
            label: "Carousel Cards (2–10)",
            description: "Array of card objects. Required per card: title, text, media_url. Optional: media_height (SHORT/MEDIUM/TALL), thumbnail_url, media_description, suggestions (up to 4 per card).",
            type: "json",
            defaultValue: [
                {
                    title: "Card 1 Title", text: "Card 1 description",
                    media_url: "https://example.com/image1.jpg", media_height: "MEDIUM",
                    suggestions: [
                        { type: "reply", text: "Select", postback_data: "select_1" },
                        { type: "open_url", text: "Learn More", postback_data: "more_1",
                            url: "https://example.com/1", description: "Card 1 details" }
                    ]
                },
                {
                    title: "Card 2 Title", text: "Card 2 description",
                    media_url: "https://example.com/image2.jpg", media_height: "MEDIUM",
                    suggestions: [
                        { type: "reply", text: "Select", postback_data: "select_2" },
                        { type: "dial", text: "Call", postback_data: "dial_2",
                            phone_number: "+491234567890" }
                    ]
                }
            ],
            condition: { key: "channelType", value: "rcs-carousel" }
        },
        {
            key: "carouselSuggestions",
            label: "Global Carousel Suggestions (optional, up to 11)",
            description: "Suggestions shown below all cards (e.g. a 'No thanks' reply button)",
            type: "json",
            defaultValue: [{ type: "reply", text: "No thanks", postback_data: "decline" }],
            condition: { key: "channelType", value: "rcs-carousel" }
        },
        // ── Failover — always visible ──────────────────────────────────────────
        //
        // Extension guide (when adding new channels):
        //  1. Add the new channel as an option to `failoverChannel`
        //  2. Change condition of `failoverFrom` and `failoverText`
        //     from  { key: "failoverEnabled", value: true }
        //     to    { key: "failoverChannel",  value: "sms" }
        //  3. Add new channel-specific fields conditioned on the new value
        //  Existing saved configs keep their values → zero breaking changes.
        {
            key: "failoverEnabled",
            label: "Enable Failover",
            description: "If the primary channel delivery is rejected, automatically send a fallback message",
            type: "toggle",
            defaultValue: false
        },
        {
            key: "failoverChannel",
            label: "Failover Channel",
            type: "select",
            defaultValue: "sms",
            params: {
                options: [
                    { label: "SMS", value: "sms" }
                    // Future: { label: "WhatsApp", value: "whatsapp" }
                    // Future: { label: "MMS",       value: "mms"       }
                ]
            },
            condition: { key: "failoverEnabled", value: true }
        },
        {
            key: "failoverFrom",
            label: "Fallback Sender",
            description: "Alphanumeric ID or E.164 number for the fallback message",
            type: "cognigyText",
            defaultValue: "Vonage",
            condition: { key: "failoverEnabled", value: true }
        },
        {
            key: "failoverText",
            label: "Fallback Text",
            type: "cognigyText",
            defaultValue: "Please check our app for the latest update.",
            condition: { key: "failoverEnabled", value: true }
        },
        // ── Advanced ──────────────────────────────────────────────────────────
        {
            key: "apiRegion",
            label: "API Region",
            type: "select",
            defaultValue: "api",
            params: {
                required: true,
                options: [
                    { label: "Global (api.nexmo.com)", value: "api" },
                    { label: "Europe (api-eu.vonage.com)", value: "api-eu" },
                    { label: "United States (api-us.vonage.com)", value: "api-us" },
                    { label: "Asia-Pacific (api-ap.vonage.com)", value: "api-ap" }
                ]
            }
        },
        {
            key: "rcsCategory",
            label: "RCS Category (optional)",
            type: "select",
            defaultValue: "",
            description: "Required for some countries (e.g. France). Contact your Vonage Account Manager.",
            params: {
                options: [
                    { label: "— None —", value: "" },
                    { label: "Authentication", value: "authentication" },
                    { label: "Transaction", value: "transaction" },
                    { label: "Promotion", value: "promotion" },
                    { label: "Service Request", value: "service-request" },
                    { label: "Acknowledgement", value: "acknowledgement" }
                ]
            }
        },
        {
            key: "ttl",
            label: "TTL – Message Lifetime (seconds)",
            description: "RCS only. 20–259200 (default = 72 h). Ignored for SMS.",
            type: "number",
            defaultValue: 259200
        },
        {
            key: "clientRef",
            label: "Client Reference",
            description: "Optional tracking string (max 100 chars)",
            type: "cognigyText",
            defaultValue: ""
        },
        // ── Storage ───────────────────────────────────────────────────────────
        {
            key: "storeLocation",
            type: "select",
            label: "Store Result In",
            params: {
                options: [
                    { label: "Input", value: "input" },
                    { label: "Context", value: "context" }
                ],
                required: true
            },
            defaultValue: "input"
        },
        {
            key: "inputKey",
            type: "cognigyText",
            label: "Input Key",
            defaultValue: "vonage.message",
            condition: { key: "storeLocation", value: "input" }
        },
        {
            key: "contextKey",
            type: "cognigyText",
            label: "Context Key",
            defaultValue: "vonage.message",
            condition: { key: "storeLocation", value: "context" }
        }
    ],
    sections: [
        {
            key: "smsSection",
            label: "SMS Message",
            defaultCollapsed: false,
            fields: ["smsFrom", "smsText"],
            condition: { key: "channelType", value: "sms" }
        },
        {
            key: "rcsTextSection",
            label: "RCS Text Content",
            defaultCollapsed: false,
            fields: ["rcsTextAgentId", "textContent", "textSuggestions"],
            condition: { key: "channelType", value: "rcs-text" }
        },
        {
            key: "rcsImageSection",
            label: "RCS Image",
            defaultCollapsed: false,
            fields: ["rcsImageAgentId", "imageUrl"],
            condition: { key: "channelType", value: "rcs-image" }
        },
        {
            key: "rcsVideoSection",
            label: "RCS Video",
            defaultCollapsed: false,
            fields: ["rcsVideoAgentId", "videoUrl"],
            condition: { key: "channelType", value: "rcs-video" }
        },
        {
            key: "rcsFileSection",
            label: "RCS File / Document",
            defaultCollapsed: false,
            fields: ["rcsFileAgentId", "fileUrl"],
            condition: { key: "channelType", value: "rcs-file" }
        },
        {
            key: "rcsCardSection",
            label: "RCS Rich Card",
            defaultCollapsed: false,
            fields: [
                "rcsCardAgentId", "cardTitle", "cardText", "cardMediaUrl",
                "cardOrientation", "cardMediaHeight", "cardImageAlignment",
                "cardThumbnailUrl", "cardMediaDescription", "cardSuggestions"
            ],
            condition: { key: "channelType", value: "rcs-card" }
        },
        {
            key: "rcsCarouselSection",
            label: "RCS Carousel",
            defaultCollapsed: false,
            fields: ["rcsCarouselAgentId", "carouselCardWidth", "carouselCards", "carouselSuggestions"],
            condition: { key: "channelType", value: "rcs-carousel" }
        },
        {
            key: "failoverSection",
            label: "Failover",
            defaultCollapsed: false,
            fields: ["failoverEnabled", "failoverChannel", "failoverFrom", "failoverText"]
        },
        {
            key: "advanced",
            label: "Advanced",
            defaultCollapsed: true,
            fields: ["apiRegion", "rcsCategory", "ttl", "clientRef"]
        },
        {
            key: "storageOption",
            label: "Storage Option",
            defaultCollapsed: true,
            fields: ["storeLocation", "inputKey", "contextKey"]
        }
    ],
    form: [
        { type: "field", key: "connection" },
        { type: "field", key: "channelType" },
        { type: "field", key: "to" },
        { type: "section", key: "smsSection" },
        { type: "section", key: "rcsTextSection" },
        { type: "section", key: "rcsImageSection" },
        { type: "section", key: "rcsVideoSection" },
        { type: "section", key: "rcsFileSection" },
        { type: "section", key: "rcsCardSection" },
        { type: "section", key: "rcsCarouselSection" },
        { type: "section", key: "failoverSection" },
        { type: "section", key: "advanced" },
        { type: "section", key: "storageOption" }
    ],
    appearance: { color: "#fff" },
    dependencies: { children: ["onMessagesSuccess", "onMessagesError"] },
    // @ts-ignore
    function: async ({ cognigy, config, childConfigs }) => {
        var _a, _b;
        const { api } = cognigy;
        const { connection, to, channelType, failoverEnabled, failoverChannel, failoverFrom, failoverText, rcsCategory, ttl, clientRef, apiRegion, storeLocation, inputKey, contextKey } = config;
        const { applicationId, privateKey } = connection;
        try {
            const token = (0, jwtHelper_1.generateVonageJWT)(applicationId, privateKey);
            const REGION_HOST = {
                "api": "api.nexmo.com",
                "api-eu": "api-eu.vonage.com",
                "api-us": "api-us.vonage.com",
                "api-ap": "api-ap.vonage.com",
            };
            const host = (_a = REGION_HOST[apiRegion]) !== null && _a !== void 0 ? _a : "api.nexmo.com";
            const endpoint = `https://${host}/v1/messages`;
            const body = Object.assign(Object.assign({}, buildPayload(config)), { to });
            if (channelType === "sms") {
                if (clientRef) {
                    body.client_ref = clientRef.substring(0, 40);
                }
            }
            else {
                if (rcsCategory) {
                    body.rcs = Object.assign(Object.assign({}, ((_b = body.rcs) !== null && _b !== void 0 ? _b : {})), { category: rcsCategory });
                }
                if (ttl && ttl > 0) {
                    body.ttl = ttl;
                }
                if (clientRef) {
                    body.client_ref = clientRef.substring(0, 100);
                }
                if (failoverEnabled && failoverFrom && failoverText) {
                    body.failover = [{
                            channel: failoverChannel !== null && failoverChannel !== void 0 ? failoverChannel : "sms",
                            message_type: "text",
                            from: failoverFrom,
                            to,
                            text: failoverText
                        }];
                }
            }
            const response = await (0, axios_1.default)({
                method: "post",
                url: endpoint,
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Vonage-Product-Path": "extension-cognigy",
                    "Content-Type": "application/json",
                    Accept: "application/json"
                },
                data: body
            });
            const onSuccessChild = childConfigs.find(c => c.type === "onMessagesSuccess");
            if (onSuccessChild) {
                api.setNextNode(onSuccessChild.id);
            }
            if (storeLocation === "context") {
                api.addToContext(contextKey, response.data, "simple");
            }
            else {
                // @ts-ignore
                api.addToInput(inputKey, response.data);
            }
        }
        catch (error) {
            const onErrorChild = childConfigs.find(c => c.type === "onMessagesError");
            if (onErrorChild) {
                api.setNextNode(onErrorChild.id);
            }
            const errData = error.response ? error.response.data : error.message;
            if (storeLocation === "context") {
                api.addToContext(contextKey, errData, "simple");
            }
            else {
                // @ts-ignore
                api.addToInput(inputKey, errData);
            }
        }
    }
});
exports.onMessagesSuccess = (0, extension_tools_1.createNodeDescriptor)({
    type: "onMessagesSuccess",
    parentType: "sendMessagesAPI",
    defaultLabel: "On Success",
    appearance: { color: "#61d188", textColor: "white", variant: "mini" }
});
exports.onMessagesError = (0, extension_tools_1.createNodeDescriptor)({
    type: "onMessagesError",
    parentType: "sendMessagesAPI",
    defaultLabel: "On Error",
    appearance: { color: "#cf142b", textColor: "white", variant: "mini" }
});
//# sourceMappingURL=sendMessagesAPI.js.map
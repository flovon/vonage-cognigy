"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onMessagesJsonError = exports.onMessagesJsonSuccess = exports.messagesAPIJsonNode = void 0;
const extension_tools_1 = require("@cognigy/extension-tools");
const axios_1 = require("axios");
const jwtHelper_1 = require("../helpers/jwtHelper");
function parseJSON(val) {
    if (val == null)
        return undefined;
    if (typeof val === "object")
        return val;
    try {
        return JSON.parse(String(val));
    }
    catch (_a) {
        return undefined;
    }
}
exports.messagesAPIJsonNode = (0, extension_tools_1.createNodeDescriptor)({
    type: "messagesAPIJson",
    defaultLabel: "Messages API (Raw JSON)",
    summary: "POST a raw JSON payload directly to the Vonage Messages API — full control over every field",
    appearance: { color: "#1f3c88" },
    tags: ["message", "vonage", "json"],
    dependencies: { children: ["onMessagesJsonSuccess", "onMessagesJsonError"] },
    fields: [
        {
            key: "connection",
            label: "Vonage JWT Connection",
            type: "connection",
            params: { connectionType: "vonageJWT", required: true }
        },
        {
            key: "rawJson",
            label: "Messages API Payload (JSON)",
            description: "Complete Vonage Messages API request body. Must include at minimum: channel, message_type, from, to. Optionally add failover, client_ref, ttl, etc.",
            type: "json",
            defaultValue: {
                "channel": "mms",
                "message_type": "image",
                "from": "15551234567",
                "to": "14155550100",
                "image": {
                    "url": "https://example.com/image.jpg",
                    "caption": "Check out this image!"
                },
                "failover": [
                    {
                        "channel": "sms",
                        "message_type": "text",
                        "from": "15551234567",
                        "to": "14155550100",
                        "text": "Fallback: Check out https://example.com/image.jpg"
                    }
                ]
            },
            params: { required: true }
        },
        {
            key: "apiRegion",
            label: "API Region",
            type: "select",
            defaultValue: "api",
            params: {
                required: false,
                options: [
                    { label: "Global  (api.nexmo.com)", value: "api" },
                    { label: "EU      (api-eu.vonage.com)", value: "api-eu" },
                    { label: "AP      (api-ap.vonage.com)", value: "api-ap" },
                    { label: "CA      (api-ca.vonage.com)", value: "api-ca" }
                ]
            }
        },
        {
            key: "storeLocation",
            type: "select",
            label: "Store Result In",
            defaultValue: "input",
            params: {
                options: [
                    { label: "Input", value: "input" },
                    { label: "Context", value: "context" }
                ],
                required: true
            }
        },
        {
            key: "inputKey",
            type: "cognigyText",
            label: "Input Key",
            defaultValue: "vonage",
            condition: { key: "storeLocation", value: "input" }
        },
        {
            key: "contextKey",
            type: "cognigyText",
            label: "Context Key",
            defaultValue: "vonage",
            condition: { key: "storeLocation", value: "context" }
        }
    ],
    sections: [
        {
            key: "payloadSection",
            label: "Payload",
            defaultCollapsed: false,
            fields: ["rawJson"]
        },
        {
            key: "advancedSection",
            label: "Advanced",
            defaultCollapsed: true,
            fields: ["apiRegion"]
        },
        {
            key: "storageOption",
            label: "Storage",
            defaultCollapsed: true,
            fields: ["storeLocation", "inputKey", "contextKey"]
        }
    ],
    form: [
        { type: "field", key: "connection" },
        { type: "section", key: "payloadSection" },
        { type: "section", key: "advancedSection" },
        { type: "section", key: "storageOption" }
    ],
    function: async ({ cognigy, config, childConfigs }) => {
        var _a, _b, _c, _d, _e;
        const { api } = cognigy;
        const { connection, rawJson, apiRegion, storeLocation, inputKey, contextKey } = config;
        const { applicationId, privateKey } = connection;
        try {
            const token = (0, jwtHelper_1.generateVonageJWT)(applicationId, privateKey);
            const REGION_HOST = {
                "api": "api.nexmo.com",
                "api-eu": "api-eu.vonage.com",
                "api-ap": "api-ap.vonage.com",
                "api-ca": "api-ca.vonage.com",
            };
            const host = (_a = REGION_HOST[apiRegion || "api"]) !== null && _a !== void 0 ? _a : "api.nexmo.com";
            const endpoint = `https://${host}/v1/messages`;
            const body = parseJSON(rawJson);
            if (!body || typeof body !== "object" || Array.isArray(body)) {
                throw new Error("Invalid JSON payload — must be a JSON object.");
            }
            const response = await axios_1.default.post(endpoint, body, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                    "Vonage-Product-Path": "extension-cognigy"
                }
            });
            const result = {
                success: true,
                messageUuid: (_b = response.data) === null || _b === void 0 ? void 0 : _b.message_uuid,
                data: response.data
            };
            if (storeLocation === "context") {
                api.addToContext(contextKey, result, "simple");
            }
            else {
                api.addToInput(inputKey, result);
            }
            const onSuccessChild = childConfigs.find((c) => c.type === "onMessagesJsonSuccess");
            if (onSuccessChild)
                api.setNextNode(onSuccessChild.id);
        }
        catch (err) {
            const e = err;
            const result = {
                success: false,
                error: (_e = (_d = (_c = e === null || e === void 0 ? void 0 : e.response) === null || _c === void 0 ? void 0 : _c.data) !== null && _d !== void 0 ? _d : e === null || e === void 0 ? void 0 : e.message) !== null && _e !== void 0 ? _e : "Unknown error"
            };
            if (storeLocation === "context") {
                api.addToContext(contextKey, result, "simple");
            }
            else {
                api.addToInput(inputKey, result);
            }
            const onErrorChild = childConfigs.find((c) => c.type === "onMessagesJsonError");
            if (onErrorChild)
                api.setNextNode(onErrorChild.id);
        }
    }
});
exports.onMessagesJsonSuccess = (0, extension_tools_1.createNodeDescriptor)({
    type: "onMessagesJsonSuccess",
    parentType: "messagesAPIJson",
    defaultLabel: "On Success",
    appearance: { color: "#61d188", textColor: "white", variant: "mini" }
});
exports.onMessagesJsonError = (0, extension_tools_1.createNodeDescriptor)({
    type: "onMessagesJsonError",
    parentType: "messagesAPIJson",
    defaultLabel: "On Error",
    appearance: { color: "#cf142b", textColor: "white", variant: "mini" }
});
//# sourceMappingURL=messagesAPIJson.js.map
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onError = exports.onSuccess = exports.sendSMSLegacyNode = void 0;
const extension_tools_1 = require("@cognigy/extension-tools");
const axios_1 = require("axios");
exports.sendSMSLegacyNode = (0, extension_tools_1.createNodeDescriptor)({
    type: "sendSMS",
    defaultLabel: "Send SMS (Legacy)",
    summary: "Sends an SMS via Vonage API Key & Secret (Nexmo REST API)",
    fields: [
        {
            key: "connection",
            label: "Vonage Legacy Connection",
            type: "connection",
            params: { connectionType: "vonage", required: true }
        },
        {
            key: "from",
            label: "From",
            description: "The sender name or number of the SMS",
            type: "cognigyText",
            defaultValue: "Cognigy",
            params: { required: true }
        },
        {
            key: "to",
            label: "To",
            description: "Receiver telephone number including country code, e.g. 49123456789",
            type: "cognigyText",
            defaultValue: "49123456789",
            params: { required: true }
        },
        {
            key: "text",
            label: "Text",
            type: "cognigyText",
            params: { required: true }
        },
        {
            key: "storeLocation",
            type: "select",
            label: "Where to store the result",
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
            label: "Input Key to store Result",
            defaultValue: "vonage.sms",
            condition: { key: "storeLocation", value: "input" }
        },
        {
            key: "contextKey",
            type: "cognigyText",
            label: "Context Key to store Result",
            defaultValue: "vonage.sms",
            condition: { key: "storeLocation", value: "context" }
        }
    ],
    sections: [
        {
            key: "storageOption",
            label: "Storage Option",
            defaultCollapsed: true,
            fields: ["storeLocation", "inputKey", "contextKey"]
        }
    ],
    form: [
        { type: "field", key: "connection" },
        { type: "field", key: "from" },
        { type: "field", key: "to" },
        { type: "field", key: "text" },
        { type: "section", key: "storageOption" }
    ],
    appearance: { color: "#fff" },
    dependencies: { children: ["onSuccess", "onError"] },
    // @ts-ignore
    function: async ({ cognigy, config, childConfigs }) => {
        const { api } = cognigy;
        const { connection, text, from, to, storeLocation, inputKey, contextKey } = config;
        const { apiKey, apiSecret } = connection;
        try {
            const response = await (0, axios_1.default)({
                method: "post",
                url: "https://rest.nexmo.com/sms/json",
                headers: {
                    "Accept": "application/json",
                    "Content-Type": "application/json",
                    "Vonage-Product-Path": "extension-cognigy"
                },
                data: { api_key: apiKey, api_secret: apiSecret, from, to, text }
            });
            const onSuccessChild = childConfigs.find(c => c.type === "onSuccess");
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
            const onErrorChild = childConfigs.find(c => c.type === "onError");
            if (onErrorChild) {
                api.setNextNode(onErrorChild.id);
            }
            if (storeLocation === "context") {
                api.addToContext(contextKey, error.message, "simple");
            }
            else {
                // @ts-ignore
                api.addToInput(inputKey, error.message);
            }
        }
    }
});
exports.onSuccess = (0, extension_tools_1.createNodeDescriptor)({
    type: "onSuccess",
    parentType: "sendSMS",
    defaultLabel: "On Success",
    appearance: { color: "#61d188", textColor: "white", variant: "mini" }
});
exports.onError = (0, extension_tools_1.createNodeDescriptor)({
    type: "onError",
    parentType: "sendSMS",
    defaultLabel: "On Error",
    appearance: { color: "#cf142b", textColor: "white", variant: "mini" }
});
//# sourceMappingURL=sendSMSLegacy.js.map
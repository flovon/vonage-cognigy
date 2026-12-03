"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendVerifyPinLegacyNode = void 0;
const extension_tools_1 = require("@cognigy/extension-tools");
const axios_1 = require("axios");
exports.sendVerifyPinLegacyNode = (0, extension_tools_1.createNodeDescriptor)({
    type: "sendVerifyPin",
    defaultLabel: "Send Verify Pin (Legacy)",
    summary: "Sends a Verify PIN via Vonage API Key & Secret (Verify v1)",
    fields: [
        {
            key: "connection",
            label: "Vonage Legacy Connection",
            type: "connection",
            params: { connectionType: "vonage", required: true }
        },
        {
            key: "brandName",
            label: "Brand Name",
            description: "The name of the brand that sends the verification pin",
            type: "cognigyText",
            defaultValue: "Cognigy",
            params: { required: true }
        },
        {
            key: "receiverNumber",
            label: "Receiver Number",
            description: "Receiver telephone number including country code, e.g. 49123456789",
            type: "cognigyText",
            defaultValue: "49123456789",
            params: { required: true }
        },
        {
            key: "pinExpiry",
            label: "Pin Expiry",
            description: "Seconds until the code expires (60–3600)",
            type: "number",
            defaultValue: 300
        },
        {
            key: "codeLength",
            label: "Code Length",
            type: "select",
            defaultValue: "4",
            params: {
                options: [
                    { label: "4", value: "4" },
                    { label: "6", value: "6" }
                ]
            }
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
            defaultValue: "vonage.pin",
            condition: { key: "storeLocation", value: "input" }
        },
        {
            key: "contextKey",
            type: "cognigyText",
            label: "Context Key to store Result",
            defaultValue: "vonage.pin",
            condition: { key: "storeLocation", value: "context" }
        }
    ],
    sections: [
        {
            key: "advanced",
            label: "Advanced",
            defaultCollapsed: true,
            fields: ["pinExpiry", "codeLength"]
        },
        {
            key: "storageOption",
            label: "Storage Option",
            defaultCollapsed: true,
            fields: ["storeLocation", "inputKey", "contextKey"]
        }
    ],
    tokens: [
        { label: "Verify Request Id", type: "input", script: "input.vonage.pin.request_id" }
    ],
    form: [
        { type: "field", key: "connection" },
        { type: "field", key: "brandName" },
        { type: "field", key: "receiverNumber" },
        { type: "section", key: "advanced" },
        { type: "section", key: "storageOption" }
    ],
    appearance: { color: "#fff" },
    // @ts-ignore
    function: async ({ cognigy, config }) => {
        const { api } = cognigy;
        const { connection, pinExpiry, codeLength, brandName, receiverNumber, storeLocation, inputKey, contextKey } = config;
        const { apiKey, apiSecret } = connection;
        try {
            const response = await (0, axios_1.default)({
                method: "get",
                url: `https://api.nexmo.com/verify/json?api_key=${apiKey}&api_secret=${apiSecret}&number=${receiverNumber}&brand=${brandName}&pin_expiry=${pinExpiry}&code_length=${codeLength}`,
                headers: {
                    "Accept": "application/json",
                    "Content-Type": "application/x-www-form-urlencoded",
                    "Vonage-Product-Path": "extension-cognigy"
                }
            });
            if (storeLocation === "context") {
                api.addToContext(contextKey, response.data, "simple");
            }
            else {
                // @ts-ignore
                api.addToInput(inputKey, response.data);
            }
        }
        catch (error) {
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
//# sourceMappingURL=sendVerifyPinLegacy.js.map
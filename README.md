# Vonage Extension for Cognigy.AI

> **Version:** 5\.0  
> **Extension nodes covered:** Send Message (Messages API), Messages API (Raw JSON), Identity Insights, RCS Capability Check, Send Verify Code (V2), Check Verify Code (V2), Send SMS (Legacy), Send Verify PIN (Legacy), Check Verify PIN (Legacy)

---

## Table of Contents

1. [Overview](#1-overview)
2. [Prerequisites &amp; Vonage Setup](#2-prerequisites--vonage-setup)
   
   * 2\.1 [Create a Vonage Account](#21-create-a-vonage-account)
   * 2\.2 [Create a Vonage Application](#22-create-a-vonage-application)
   * 2\.3 [Enable Capabilities per Use Case](#23-enable-capabilities-per-use-case)
   * 2\.4 [Configure Webhooks](#24-configure-webhooks)
   * 2\.5 [Generate &amp; Download Your Private Key](#25-generate--download-your-private-key)
   * 2\.6 [RCS Agent Setup](#26-rcs-agent-setup)
   * 2\.7 [Network API Access (Identity Insights)](#27-network-api-access-identity-insights)
3. [Cognigy Connection Setup](#3-cognigy-connection-setup)
4. [Nodes Reference](#4-nodes-reference)
   
   * 4\.1 [Send Message — Messages API](#41-send-message--messages-api)
   * 4\.2 [Messages API (Raw JSON)](#42-messages-api-raw-json)
   * 4\.3 [Identity Insights](#43-identity-insights)
   * 4\.4 [RCS Capability Check](#44-rcs-capability-check)
   * 4\.5 [Send Verify Code (V2)](#45-send-verify-code-v2)
   * 4\.6 [Check Verify Code (V2)](#46-check-verify-code-v2)
   * 4\.7 [Send SMS (Legacy)](#47-send-sms-legacy)
   * 4\.8 [Send Verify PIN (Legacy)](#48-send-verify-pin-legacy)
   * 4\.9 [Check Verify PIN (Legacy)](#49-check-verify-pin-legacy)
5. [Output Structure](#5-output-structure)
6. [Using Cognigy Variables in JSON Fields](#6-using-cognigy-variables-in-json-fields)
7. [FAQ &amp; Troubleshooting](#7-faq--troubleshooting)

---

## 1. Overview

This extension connects Cognigy.AI flows to the **Vonage Communications Platform**. It covers:


| Node                        | API                             | Auth             |
| --------------------------- | ------------------------------- | ---------------- |
| Send Message (Messages API) | Vonage Messages API v1          | JWT              |
| Messages API (Raw JSON)     | Vonage Messages API v1          | JWT              |
| Identity Insights           | Vonage Identity Insights API v1 | JWT              |
| RCS Capability Check        | Vonage Channel Manager API v1   | JWT              |
| Send Verify Code (V2)       | Vonage Verify API v2            | JWT              |
| Check Verify Code (V2)      | Vonage Verify API v2            | JWT              |
| Send SMS (Legacy)           | Nexmo SMS REST API v1           | API Key + Secret |
| Send Verify PIN (Legacy)    | Vonage Verify API v1            | API Key + Secret |
| Check Verify PIN (Legacy)   | Vonage Verify API v1            | API Key + Secret |


All v5.0 nodes use **JWT authentication** via a Vonage Application. The legacy nodes (v4.0 backward compatibility) use API Key &amp; Secret.

![Vonage extension node picker in Cognigy.AI flow editor showing all nodes](./docs/1.%20Node%20Picker.png)

---

## 2. Prerequisites &amp; Vonage Setup

### 2.1 Create a Vonage Account

If you do not yet have a Vonage account, sign up at [https://dashboard.vonage.com](https://dashboard.vonage.com). You will receive an **API Key** and **API Secret** automatically — these are only needed for legacy nodes. All v5.0 nodes use a Vonage Application with JWT credentials instead.

---

### 2.2 Create a Vonage Application

All v5.0 nodes authenticate using a **Vonage Application** (not your account API Key).

1. Log into [dashboard.vonage.com](https://dashboard.vonage.com)
2. Navigate to **Applications → Create a new application**
3. Enter a name, e.g. `Cognigy Production`
4. Enable the capabilities you need (see section 2.3)
5. Under **Public and Private Key**, click **Generate key pair** — this downloads `private.key` automatically and stores the public key in Vonage
6. Click **Save changes**
7. Copy the **Application ID** shown at the top of the application page

![Vonage Dashboard — Create Application page with capabilities section visible](./docs/2.%20Create%20Application%20.png)

---

### 2.3 Enable Capabilities per Use Case

Each capability must be explicitly enabled on your Application. Enable only what you need.


| Capability       | Required for                                  | Notes                                       |
| ---------------- | --------------------------------------------- | ------------------------------------------- |
| **Messages**     | Send Message, Messages API (Raw JSON)         | Enables the Vonage Messages API v1          |
| **Verify**       | Send Verify Code (V2), Check Verify Code (V2) | Enables Verify API v2                       |
| **Network APIs** | Identity Insights, RCS Capability Check       | Required for CAMARA / Network Registry APIs |


You can enable multiple capabilities on a single Application. For example, a single Application can have both **Messages** and **Verify** enabled.

![Vonage Application capabilities panel with Messages, Verify, and Network APIs toggled on](./docs/3.%20Application%20Capabilities.png)

---

### 2.4 Configure Webhooks

Vonage requires webhook URLs to be set when enabling certain capabilities. The extension **does not use inbound webhooks** — it only makes outbound API calls from Cognigy. However, Vonage's dashboard may require non-empty values before the application can be saved.

**Recommendation:** Use one of the following options for the required webhook fields:


| Option                     | Description                                                                                                                                                                |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Request Bin / Logger**   | Use a service like [webhook.site](https://webhook.site) or [pipedream.com](https://pipedream.com) as a temporary inbound logger to inspect raw events during development   |
| **Cognigy REST Endpoint**  | Create a Cognigy flow with a REST Endpoint and point Vonage webhooks to it — useful if you later want to handle inbound messages or delivery receipts in the same platform |
| **Vonage RCS Integration** | For RCS inbound messages, consider the native Vonage ↔ Cognigy integration instead of a manual webhook                                                                     |


**Webhook fields per capability:**

**Messages capability:**

* `Inbound URL` — receives incoming messages (MO). Required by Vonage but not used by this extension.
* `Status URL` — receives delivery receipts. Required by Vonage but not used by this extension.

**Verify capability:**

* No webhook fields are required for Verify V2 when used in outbound OTP mode.

**Network APIs capability:**

* No webhook configuration required.

> ⚠️ Vonage will not save an Application with the **Messages** capability enabled unless both webhook URLs are populated. Enter a valid HTTPS URL as a placeholder if needed.

![Vonage Application webhooks section — Messages Inbound URL and Status URL fields](./docs/4.%20Application%20Messages%20Webhook.png)

---

### 2.5 Generate &amp; Download Your Private Key

When you generate a key pair in step 2.2, `private.key` is downloaded automatically. Keep it safe — Vonage does not store the private key.

When entering the private key in Cognigy (see section 3), paste the full PEM content including the `-----BEGIN PRIVATE KEY-----` and `-----END PRIVATE KEY-----` headers..

---

### 2.6 RCS Agent Setup

RCS messages and RCS Capability Checks require a fully configured and **launched** RCS Agent. An agent that is still in draft or sandbox status cannot send messages to real end-user devices.

**Steps to create and launch an RCS Agent:**

1. In the Vonage Dashboard, navigate to **Channels → RCS**
2. Follow the **RCS Agent Builder** to configure your sender identity, logo, description, and contact details
3. Submit the agent for verification — Google reviews it before launch
4. Once approved, the agent status changes to **Launched**
5. Note the **Sender ID** of your agent — this is the value you enter in the `RCS Agent Sender ID` field of the Send Message and RCS Capability Check nodes

📖 **Full guide:** [Vonage RCS Agent Builder Guide](https://developer.vonage.com/en/messages/guides/rcs/rcs-agent-builder-guide?source=messages)

> ⚠️ The `sender_id` in the node must exactly match the Sender ID shown in your RCS Agent configuration, including case.

![Vonage Dashboard — RCS Agent page showing Sender ID and status = Launched](./docs/5.%20RCS%20Agent%20Builder%20Sender%20ID.png)

---

### 2.7 Network API Access (Identity Insights)

The Identity Insights API and the internal country resolution step of the RCS Capability Check node use **Vonage Network APIs**, which are powered by CAMARA-compliant mobile network operator integrations.

**Two levels of access exist:**


| Registry Type  | Access                                 | Insights available                                                         |
| -------------- | -------------------------------------- | -------------------------------------------------------------------------- |
| **Playground** | Automatic, all Vonage accounts         | Limited sandbox insights, use `purpose: FraudPreventionAndDetection`       |
| **Production** | Must be requested per operator network | Full production insights, purpose must match your approved network profile |


To request production Network API access, follow the [Network Registry guide](https://developer.vonage.com/en/getting-started-network/concepts/network-registry).

For the **RCS Capability Check** node, the internal Identity Insights call uses the `format` insight only — this insight does not require Network Registry access and works out of the box.

![Vonage Dashboard — Network Registry section](./docs/6.%20Network%20Registry.png)

---

## 3. Cognigy Connection Setup

The extension uses two connection types.

### Vonage Application (JWT) — for all v5.0 nodes

1. In Cognigy, go to **Manage → Connections → New Connection**
2. Select **Vonage Application (JWT)**
3. Fill in:


| Field           | Value                                                                     |
| --------------- | ------------------------------------------------------------------------- |
| `applicationId` | Your Vonage Application UUID, e.g. `aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee` |
| `privateKey`    | Full PEM content of your `private.key` file                               |


![Cognigy.AI Connection dialog — Vonage Application (JWT) fields](./docs/8.%20Cognigy%20JWT%20Connect%20Dialog.png)

### Vonage API Key &amp; Secret (Legacy) — for legacy nodes only


| Field       | Value                                                          |
| ----------- | -------------------------------------------------------------- |
| `apiKey`    | Your Vonage account API key (found on the dashboard home page) |
| `apiSecret` | Your Vonage account API secret                                 |


---

## 4. Nodes Reference

---

### 4.1 Send Message — Messages API

Sends an SMS or RCS message using the Vonage Messages API v1. A single node covers some supported channel/message-type combinations. Each channel type shows only the fields relevant to that type.(a full Messages API Support is provided via the JSON node)

![Send Message node — Channel selector dropdown showing SMS and all RCS options](./docs/7.%20Messages%20API%20Node.png)

#### Common fields (always visible)


| Field                          | Type       | Required | Description                                                            |
| ------------------------------ | ---------- | -------- | ---------------------------------------------------------------------- |
| **Connection**                 | Connection | ✅        | Vonage Application (JWT) connection                                    |
| **Channel &amp; Message Type** | Select     | ✅        | Selects the channel. See table below.                                  |
| **To**                         | Text       | ✅        | Recipient phone number in E.164 format without `+`, e.g. `49151234567` |


#### Channel &amp; Message Types


| Value          | Description                                                                     |
| -------------- | ------------------------------------------------------------------------------- |
| `sms`          | Plain-text SMS                                                                  |
| `rcs-text`     | RCS text message with optional quick-reply suggestion chips                     |
| `rcs-image`    | RCS image message (JPEG, PNG, GIF)                                              |
| `rcs-video`    | RCS video message (MP4, H.264 + AAC)                                            |
| `rcs-file`     | RCS file / document (PDF, DOCX, …)                                              |
| `rcs-card`     | RCS standalone rich card with media, title, description, and suggestion buttons |
| `rcs-carousel` | RCS carousel of 2–10 rich cards                                                 |


#### SMS fields


| Field    | Type | Required | Description                                                            |
| -------- | ---- | -------- | ---------------------------------------------------------------------- |
| **From** | Text | ✅        | Sender number or alphanumeric ID, e.g. `VonageBot`                     |
| **Text** | Text | ✅        | Message body. Max 1600 characters (multi-part SMS sent automatically). |


#### RCS — Text fields


| Field                    | Type | Required | Description                                                                                                                                                                              |
| ------------------------ | ---- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RCS Agent Sender ID**  | Text | ✅        | The Sender ID of your launched RCS Agent                                                                                                                                                 |
| **Text**                 | Text | ✅        | Message body                                                                                                                                                                             |
| **Quick Replies (JSON)** | JSON | ➖        | Array of suggestion objects. See example below. Cognigy variables (`{{context.*}}`, `{{input.*}}`) are resolved before execution — see [§ 6](#6-using-cognigy-variables-in-json-fields). |


```json
[
  { "type": "reply", "text": "Yes", "postback_data": "yes" },
  { "type": "reply", "text": "No",  "postback_data": "no"  }
]
```

#### RCS — Image fields


| Field                   | Type | Required | Description                                |
| ----------------------- | ---- | -------- | ------------------------------------------ |
| **RCS Agent Sender ID** | Text | ✅        | Sender ID of your launched RCS Agent       |
| **Image URL**           | Text | ✅        | Publicly accessible HTTPS URL of the image |


#### RCS — Video fields


| Field                   | Type | Required | Description                                    |
| ----------------------- | ---- | -------- | ---------------------------------------------- |
| **RCS Agent Sender ID** | Text | ✅        | Sender ID of your launched RCS Agent           |
| **Video URL**           | Text | ✅        | Publicly accessible HTTPS URL of the MP4 video |


#### RCS — File fields


| Field                   | Type | Required | Description                                   |
| ----------------------- | ---- | -------- | --------------------------------------------- |
| **RCS Agent Sender ID** | Text | ✅        | Sender ID of your launched RCS Agent          |
| **File URL**            | Text | ✅        | Publicly accessible HTTPS URL of the document |


#### RCS — Rich Card fields


| Field                   | Type   | Required | Description                                                                                                                               |
| ----------------------- | ------ | -------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| **RCS Agent Sender ID** | Text   | ✅        | Sender ID of your launched RCS Agent                                                                                                      |
| **Card Orientation**    | Select | ✅        | `HORIZONTAL` or `VERTICAL`                                                                                                                |
| **Image Alignment**     | Select | ✅        | `LEFT` or `RIGHT` (horizontal cards only)                                                                                                 |
| **Image URL**           | Text   | ➖        | Card header image                                                                                                                         |
| **Image Height**        | Select | ➖        | `SHORT`, `MEDIUM`, or `TALL`                                                                                                              |
| **Card Title**          | Text   | ➖        | Bold title text                                                                                                                           |
| **Card Description**    | Text   | ➖        | Body text below the title                                                                                                                 |
| **Suggestions (JSON)**  | JSON   | ➖        | Array of suggestion button objects. See example below. Supports Cognigy variables — see [§ 6](#6-using-cognigy-variables-in-json-fields). |


```json
[
  { "type": "reply",
    "text": "Learn more",        "postback_data": "learn_more"                           },

  { "type": "open_url",
    "text": "Open website",      "postback_data": "open_url_1",
    "url": "https://www.example.com",
    "description": "Our website"                                                         },

  { "type": "open_url_in_webview",
    "text": "Open in app",       "postback_data": "webview_1",
    "url": "https://www.example.com/offer",
    "description": "Special offer page",
    "view_mode": "FULL"                                                                  },

  { "type": "dial",
    "text": "Call us",           "postback_data": "dial_1",
    "phone_number": "+49301234567",
    "fallback_url": "https://www.example.com/contact"                                    },

  { "type": "view_location",
    "text": "Find us",           "postback_data": "map_1",
    "latitude": "52.520008",     "longitude": "13.404954",
    "pin_label": "Our Office",
    "fallback_url": "https://www.google.com/maps/@52.520008,13.404954,15z"               }
]
```

> **`open_url` vs `open_url_in_webview`**
> 
> * `open_url` — opens the URL in the device's **default browser** or a registered app handler.
> * `open_url_in_webview` — opens the URL **inside the RCS messaging app** as an embedded webview. The `view_mode` controls the height of the overlay:
> 
> 
> | `view_mode` | Webview height                               |
> | ----------- | -------------------------------------------- |
> | `HALF`      | Covers roughly the bottom half of the screen |
> | `TALL`      | Covers roughly ¾ of the screen               |
> | `FULL`      | Full-screen overlay                          |
> 

#### RCS — Carousel fields


| Field                           | Type   | Required | Description                                                                                                                                                                                                     |
| ------------------------------- | ------ | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RCS Agent Sender ID**         | Text   | ✅        | Sender ID of your launched RCS Agent                                                                                                                                                                            |
| **Card Width**                  | Select | ✅        | `SMALL` (180 DP) or `MEDIUM` (296 DP)                                                                                                                                                                           |
| **Carousel Cards (2–10)**       | JSON   | ✅        | Array of 2–10 card objects. See field names and example below. Supports Cognigy variables — see [§ 6](#6-using-cognigy-variables-in-json-fields).                                                               |
| **Global Carousel Suggestions** | JSON   | ➖        | Up to 11 suggestion chips shown **below all cards** (e.g. a "No thanks" reply). Should not duplicate chips inside the cards. Supports Cognigy variables — see [§ 6](#6-using-cognigy-variables-in-json-fields). |


> ⚠️ Carousels support **vertical cards only**. `card_orientation` and `image_alignment` are not applicable.

**Card object fields:**


| Field               | Type   | Required | Description                                                                          |
| ------------------- | ------ | -------- | ------------------------------------------------------------------------------------ |
| `title`             | string | ➖¹       | Card headline. Max 200 characters.                                                   |
| `text`              | string | ➖¹       | Card description / body text. Max 2000 characters.                                   |
| `media_url`         | string | ➖¹       | HTTPS URL of an image, GIF, or video (H.264 MP4).                                    |
| `media_height`      | string | ➖        | `SHORT` (112 DP), `MEDIUM` (168 DP), or `TALL` (264 DP). Default: `MEDIUM`.          |
| `media_description` | string | ➖        | Accessibility description for the media.                                             |
| `thumbnail_url`     | string | ➖        | Preview thumbnail URL (max 100 kB, recommended ≤ 50 kB). Also used as video preview. |
| `suggestions`       | array  | ➖        | Up to **4** suggestion chips inside this card (see suggestion types above).          |


> ¹ At least one of `title`, `text`, or `media_url` is required per card.

**Carousel Cards (JSON) — full example:**

```json
[
  {
    "title": "Premium Plan",
    "text": "Unlimited calls and 50 GB data. Perfect for heavy users.",
    "media_url": "https://example.com/plan-premium.jpg",
    "media_height": "TALL",
    "thumbnail_url": "https://example.com/plan-premium-thumb.jpg",
    "media_description": "Premium plan hero image",
    "suggestions": [
      { "type": "reply",    "text": "Choose Premium", "postback_data": "plan_premium" },
      { "type": "open_url", "text": "Details",        "postback_data": "details_premium",
        "url": "https://example.com/premium", "description": "Full plan details" }
    ]
  },
  {
    "title": "Standard Plan",
    "text": "20 GB data and 200 minutes. Great value for everyday use.",
    "media_url": "https://example.com/plan-standard.jpg",
    "media_height": "TALL",
    "suggestions": [
      { "type": "reply",    "text": "Choose Standard", "postback_data": "plan_standard" },
      { "type": "open_url", "text": "Details",         "postback_data": "details_standard",
        "url": "https://example.com/standard", "description": "Full plan details" }
    ]
  },
  {
    "title": "Basic Plan",
    "text": "5 GB data and 100 minutes. Ideal for light users.",
    "media_url": "https://example.com/plan-basic.jpg",
    "media_height": "TALL",
    "suggestions": [
      { "type": "reply", "text": "Choose Basic", "postback_data": "plan_basic" }
    ]
  }
]
```

**Global Carousel Suggestions (JSON) — example:**

```json
[
  { "type": "reply",    "text": "No thanks",   "postback_data": "decline"     },
  { "type": "open_url", "text": "Compare all", "postback_data": "compare_all",
    "url": "https://example.com/plans", "description": "All available plans" }
]
```

> 📏 **Limits:** Max 10 cards · Max 4 suggestions per card · Max 11 global chips below carousel · Total payload max 250 KB

#### Failover section

Failover is available for all RCS message types. If RCS delivery is rejected, the message is automatically retried via the configured fallback channel.


| Field                | Type   | Required | Description                                                      |
| -------------------- | ------ | -------- | ---------------------------------------------------------------- |
| **Enable Failover**  | Toggle | ➖        | Activates the failover block                                     |
| **Failover Channel** | Select | ➖        | Currently `sms`. Extensible to WhatsApp, MMS in future versions. |
| **Failover From**    | Text   | ➖        | Sender number or ID for the failover message                     |
| **Failover Text**    | Text   | ➖        | SMS fallback text                                                |


#### Advanced section


| Field                | Type   | Description                                                                                                                                                                    |
| -------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **API Region**       | Select | `Global (api.nexmo.com)`, `EU`, `AP`, or `CA`. Use EU for GDPR-sensitive flows.                                                                                                |
| **RCS Category**     | Select | `authentication` — OTPs and verification flows; `transaction` — order confirmations, shipping updates, account notifications; `promotion` — marketing and promotional messages |
| **TTL (ms)**         | Number | Time-to-live in milliseconds. After this period, undelivered messages expire.                                                                                                  |
| **Client Reference** | Text   | Optional free-text reference (max 100 chars) stored with the message record                                                                                                    |


#### Output

The node stores the raw Vonage API response under the configured key (default: `input.vonage`).

**On success** — the Vonage Messages API returns:

```json
{ "message_uuid": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee" }
```

**On error** — the error response body is stored instead, e.g.:

```json
{
  "type": "https://developer.vonage.com/api-errors/messages-olympus#1000",
  "title": "Invalid Credentials",
  "detail": "Could not authenticate you.",
  "instance": "bf0ca0bf-b3b9-4f3f-b631-b9fa1d84698b"
}
```

---

### 4.2 Messages API (Raw JSON)

Sends a message using a raw, hand-crafted Vonage Messages API JSON payload. Use this node when you need full control over the request body — for channels or message types not covered by the guided node (e.g. MMS, WhatsApp), or when you want to pass a dynamically assembled payload from a Code node.

![Messages API (Raw JSON) node — JSON editor with MMS example payload](./docs/9.%20Messages%20API%20JSON.png)

#### Fields


| Field                           | Type       | Required | Description                                                                                                                                                                                        |
| ------------------------------- | ---------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Connection**                  | Connection | ✅        | Vonage Application (JWT) connection                                                                                                                                                                |
| **Messages API Payload (JSON)** | JSON       | ✅        | Complete Vonage Messages API request body. Must include `channel`, `message_type`, `from`, and `to` at minimum. Supports Cognigy variables — see [§ 6](#6-using-cognigy-variables-in-json-fields). |
| **API Region**                  | Select     | ➖        | `Global`, `EU`, `AP`, or `CA`. Default: Global.                                                                                                                                                    |


#### Payload field — examples

**MMS image with failover:**

```json
{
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
}
```

**WhatsApp text:**

```json
{
  "channel": "whatsapp",
  "message_type": "text",
  "from": "14157386102",
  "to": "49151234567",
  "text": "Hello from Cognigy!"
}
```

**WhatsApp template:**

```json
{
  "channel": "whatsapp",
  "message_type": "template",
  "from": "14157386102",
  "to": "49151234567",
  "template": {
    "name": "my_template",
    "parameters": ["John", "Order #12345"]
  },
  "whatsapp": { "policy": "deterministic", "locale": "en-US" }
}
```

📖 Full list of supported channels and message types: [Vonage Messages API Reference](https://developer.vonage.com/en/api/messages-olympus)

---

### 4.3 Identity Insights

Retrieves real-time intelligence about a phone number. Up to 14 insights can be requested in a single API call. Each insight is a collapsed section with a toggle — only enabled insights are included in the request.

![Identity Insights node — collapsed sections view showing all 14 insight toggles](./docs/10.%20Identity%20Insights%201.png) ![Identity Insights node — SIM Swap section expanded with Period field visible](./docs/11.%20Identity%20Insights%202.png)

#### Request section


| Field                    | Type       | Required | Description                                                                                     |
| ------------------------ | ---------- | -------- | ----------------------------------------------------------------------------------------------- |
| **Connection**           | Connection | ✅        | Vonage Application (JWT) connection                                                             |
| **Phone Number (E.164)** | Text       | ✅        | Phone number to query, e.g. `14040000000`. Leading `+` is optional.                             |
| **Purpose**              | Text       | ➖        | Required only for Network Registry insights. For Playground, use `FraudPreventionAndDetection`. |


#### Insights — in order of appearance


| \#  | Insight                   | Extra fields                                                                                     | Status            |
| --- | ------------------------- | ------------------------------------------------------------------------------------------------ | ----------------- |
| 1   | **Format**                | None — returns country, timezone, number formats                                                 | GA                |
| 2   | **Original Carrier**      | None — returns initial carrier from numbering plan                                               | GA                |
| 3   | **Current Carrier**       | None — returns current carrier (mobile only)                                                     | GA                |
| 4   | **SIM Swap**              | `Period (hours)` — look-back window, 1–2400h, default 240h                                       | GA                |
| 5   | **Subscriber Match**      | 11 identity fields (see below)                                                                   | Beta              |
| 6   | **Number Recycling**      | `Check From Date (YYYY-MM-DD)`                                                                   | Developer Preview |
| 7   | **Location Verification** | `Radius (m)`, `Center Latitude`, `Center Longitude`                                              | Developer Preview |
| 8   | **Roaming**               | None                                                                                             | Developer Preview |
| 9   | **Reachability**          | None — returns DATA / SMS connectivity                                                           | Developer Preview |
| 10  | **Device Swap**           | `Period (hours)` — same as SIM Swap                                                              | Developer Preview |
| 11  | **Age Verification**      | `Age Threshold`, `Given Name`, `Family Name`, `Include Content Lock`, `Include Parental Control` | Developer Preview |
| 12  | **Subscriber Tenure**     | `Tenure From Date (YYYY-MM-DD)`                                                                  | Developer Preview |
| 13  | **Scam Signal**           | None — estimates fraud from real-time telephony context                                          | Developer Preview |
| 14  | **Advisor**               | None — evaluates all fraud models simultaneously                                                 | Developer Preview |


> ℹ️ **Insights 4–14 require Network Registry operator access** — including SIM Swap (GA), Subscriber Match (Beta), and all Developer Preview insights. Format, Original Carrier, and Current Carrier (insights 1–3) work without registration. See the [Network Registry guide](https://developer.vonage.com/en/getting-started-network/concepts/network-registry) to request production access.

#### Subscriber Match fields (Insight 5)

When Subscriber Match is enabled, fill in at least one of the following identity attributes:


| Field                  | API key                  | Description                                     |
| ---------------------- | ------------------------ | ----------------------------------------------- |
| ID Document Number     | `id_document`            | Official ID number. Required by some operators. |
| Given Name             | `given_name`             | First / given name                              |
| Family Name            | `family_name`            | Last name / surname                             |
| Birthdate              | `birthdate`              | Format: `YYYY-MM-DD`                            |
| Street Name            | `street_name`            | Street name without type                        |
| Street Number          | `street_number`          | House number                                    |
| Postal Code            | `postal_code`            | Zip / postal code                               |
| Locality / City        | `locality`               | City or town                                    |
| Region / State         | `region`                 | Region, state, or prefecture                    |
| Country                | `country`                | ISO 3166-1 alpha-2, e.g. `DE`                   |
| House Number Extension | `house_number_extension` | Apartment number, suite, etc.                   |


#### Advanced section


| Field          | Description                |
| -------------- | -------------------------- |
| **API Region** | `EU` or `US`. Default: EU. |


#### Output

```json
{
  "success": true,
  "requestId": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
  "data": {
    "request_id": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
    "insights": {
      "format": {
        "country_code": "US",
        "country_name": "United States",
        "country_prefix": "1",
        "is_format_valid": true,
        "number_international": "+14040000000",
        "number_national": "(404) 000-0000",
        "time_zones": ["America/New_York"],
        "status": { "code": "OK", "message": "Success" }
      },
      "sim_swap": {
        "is_swapped": false,
        "latest_sim_swap_at": "2024-07-08T09:30:27.504Z",
        "status": { "code": "OK", "message": "Success" }
      }
    }
  }
}
```

---

### 4.4 RCS Capability Check

Checks whether a specific device (phone number) supports RCS and returns its capability list. The country code is resolved **automatically** via an internal Identity Insights Format lookup — you only need to provide the phone number.

![RCS Capability Check node — main section with Sender ID and Phone Number fields](./docs/12.%20RCS%20Capability%20Check.png)

#### How it works (internally)

```
Phone Number (E.164)
      │
      ▼
  Identity Insights API  ──▶  format.country_code  ──▶  e.g. "DE"
      │
      ▼
  Channel Manager API  POST /rcs/agents/{sender_id}/devices/capabilities
  Body: { msisdn, country }
      │
      ▼
  On Success / On Error
```

#### Fields


| Field                    | Type       | Required | Description                                                  |
| ------------------------ | ---------- | -------- | ------------------------------------------------------------ |
| **Connection**           | Connection | ✅        | Vonage Application (JWT) connection                          |
| **RCS Agent Sender ID**  | Text       | ✅        | The Sender ID of your launched RCS Agent, e.g. `VonageAgent` |
| **Phone Number (E.164)** | Text       | ✅        | Device phone number without `+`, e.g. `447700900001`         |


#### Advanced section


| Field                        | Type   | Description                                                                                                                                                         |
| ---------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Identity Insights Region** | Select | `EU` or `US`. Region used for the internal country lookup call. Default: EU.                                                                                        |
| **Country Code Override**    | Text   | Optional ISO 3166-1 alpha-2 code, e.g. `DE`. If set, the internal Identity Insights call is **skipped**. Use this for testing or when you already know the country. |


#### Output

The node stores the raw Vonage Channel Manager API response under the configured key (default: `input.vonage`).

Both responses return **HTTP 200** — use the `rcs_supported` boolean to branch your flow, not the HTTP status code.

**RCS-capable number:**

```json
{
  "rcs_supported": true,
  "features": [
    "RICHCARD_STANDALONE",
    "ACTION_CREATE_CALENDAR_EVENT",
    "ACTION_DIAL",
    "ACTION_OPEN_URL",
    "ACTION_SHARE_LOCATION",
    "ACTION_VIEW_LOCATION",
    "RICHCARD_CAROUSEL"
  ]
}
```

**Not RCS-capable (or operator not supported):**

```json
{
  "rcs_supported": false
}
```

> ℹ️ The `features` array is only present when `rcs_supported` is `true`. Its exact contents depend on the network operator and the user's device/client.

---

### 4.5 Send Verify Code (V2)

Initiates a Vonage Verify V2 workflow to send an OTP to the user. Supports SMS, RCS, email, and voice (TTS) as primary channel, with optional SMS or voice fallback.

#### Fields


| Field           | Type       | Required | Description                                                          |
| --------------- | ---------- | -------- | -------------------------------------------------------------------- |
| **Connection**  | Connection | ✅        | Vonage Application (JWT) connection                                  |
| **Brand**       | Text       | ✅        | Name displayed in the OTP message, e.g. `MyApp`                      |
| **To**          | Text       | ✅        | Recipient phone number in E.164 format                               |
| **Channel**     | Select     | ✅        | Delivery channel: `sms`, , `RCS`, `whatsapp`, `voice`, `email`.      |
| **Code Length** | Number     | ➖        | OTP length (4–10 digits). Default: 6.                                |
| **Locale**      | Text       | ➖        | BCP-47 language tag for the message, e.g. `de-DE`. Default: `en-US`. |


#### Output

```json
{
  "success": true,
  "requestId": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"
}
```

> Store `requestId` in the Cognigy context — you need it for the **Check Verify Code** node.

---

### 4.6 Check Verify Code (V2)

Validates the OTP submitted by the user against an active Verify V2 workflow.

#### Fields


| Field          | Type       | Required | Description                                           |
| -------------- | ---------- | -------- | ----------------------------------------------------- |
| **Connection** | Connection | ✅        | Vonage Application (JWT) connection                   |
| **Request ID** | Text       | ✅        | The `requestId` returned by the Send Verify Code node |
| **Code**       | Text       | ✅        | The OTP entered by the user                           |


#### Child nodes


| Node           | Condition                    |
| -------------- | ---------------------------- |
| **On Valid**   | OTP matched successfully     |
| **On Invalid** | OTP did not match or expired |


---

### 4.7 Send SMS (Legacy)

Sends an SMS via the Nexmo REST API using API Key &amp; Secret authentication. Provided for backward compatibility with v4.0 flows.

#### Fields


| Field          | Type       | Required | Description                            |
| -------------- | ---------- | -------- | -------------------------------------- |
| **Connection** | Connection | ✅        | Vonage API Key &amp; Secret (Legacy)   |
| **From**       | Text       | ✅        | Sender number or alphanumeric ID       |
| **To**         | Text       | ✅        | Recipient phone number in E.164 format |
| **Text**       | Text       | ✅        | SMS message body                       |


---

### 4.8 Send Verify PIN (Legacy)

> ⚠️ **Verify API v1 — Sunset 30 September 2026** Vonage has announced the end-of-life of Verify API v1. All traffic must be migrated to **Verify V2** (nodes 4.5 / 4.6) before that date.
> 
> 
> | Milestone                             | Date                  |
> | ------------------------------------- | --------------------- |
> | First customer communication          | 15 April 2026         |
> | Second reminder                       | July 2026             |
> | Final "Urgent Action Required" notice | September 2026        |
> | **Official sunset date**              | **30 September 2026** |
> 
> 
> After sunset, v1 API calls will be rejected. Use nodes **4\.5 Send Verify Code (V2)** and **4\.6 Check Verify Code (V2)** as drop-in replacements.

Triggers a Vonage Verify v1 PIN workflow via API Key &amp; Secret.

#### Fields


| Field          | Type       | Required | Description                            |
| -------------- | ---------- | -------- | -------------------------------------- |
| **Connection** | Connection | ✅        | Vonage API Key &amp; Secret (Legacy)   |
| **Number**     | Text       | ✅        | Recipient phone number in E.164 format |
| **Brand**      | Text       | ✅        | Name shown in the PIN message          |


#### Output

```json
{ "request_id": "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx", "status": "0" }
```

---

### 4.9 Check Verify PIN (Legacy)

> ⚠️ **Sunset 30 September 2026** — see node 4.8 for the full migration timeline.

Validates a PIN against an active Verify v1 request.

#### Fields


| Field          | Type       | Required | Description                                |
| -------------- | ---------- | -------- | ------------------------------------------ |
| **Connection** | Connection | ✅        | Vonage API Key &amp; Secret (Legacy)       |
| **Request ID** | Text       | ✅        | `request_id` from the Send Verify PIN node |
| **Code**       | Text       | ✅        | PIN entered by the user                    |


#### Child nodes


| Node           | Condition                        |
| -------------- | -------------------------------- |
| **On Valid**   | PIN matched                      |
| **On Invalid** | PIN incorrect or request expired |


---

## 5. Output Structure

All nodes store their result in the Cognigy `input` or `context` object under the configured key (default: `vonage`).

**Success:**

```
input.vonage.success   = true
input.vonage.data      = { ... full API response ... }
```

**Error:**

```
input.vonage.success   = false
input.vonage.error     = { ... error body from Vonage API, or error message string ... }
```

Access the result in subsequent nodes using CognigyScript:

```
{{ input.vonage.data.message_uuid }}
{{ context.vonage.requestId }}
```

---

## 6. Using Cognigy Variables in JSON Fields

All JSON input fields in this extension are resolved by Cognigy **before** the node executes. This means you can embed `{{context.*}}` and `{{input.*}}` references anywhere inside the JSON — in string values, numbers, or even as dynamic keys.

### Syntax


| Reference                  | Resolves to                                  |
| -------------------------- | -------------------------------------------- |
| `{{context.variableName}}` | A value stored in the Cognigy Context object |
| `{{input.variableName}}`   | A value from the current input object        |
| `{{profile.variableName}}` | A value from the Contact Profile             |


### Examples

**Dynamic recipient and personalised text:**

```json
{
  "to": "{{context.customerPhone}}",
  "text": "Hi {{input.slots.name.value}}, your order {{context.orderId}} is on its way!"
}
```

**Carousel card count or content driven by context:**

```json
[
  {
    "title": "{{context.planName}}",
    "text": "{{context.planDescription}}",
    "media_url": "{{context.planImageUrl}}",
    "media_height": "TALL",
    "suggestions": [
      { "type": "reply", "text": "Select", "postback_data": "{{context.planId}}" }
    ]
  }
]
```

**Suggestion chips built from input:**

```json
[
  { "type": "reply", "text": "{{input.slots.option1.value}}", "postback_data": "opt_1" },
  { "type": "reply", "text": "{{input.slots.option2.value}}", "postback_data": "opt_2" }
]
```

> ⚠️ Cognigy resolves `{{…}}` tokens as strings. If a field expects a number or boolean, make sure the referenced context value is already the correct type, or cast it in a Code node before passing it to the JSON field.

---

## 7. FAQ &amp; Troubleshooting

**Q: I get `401 Unauthorized` on Messages API calls.**  
A: Check that your Application has the **Messages** capability enabled and that the private key matches the Application ID.

**Q: RCS messages are delivered as SMS even though the recipient supports RCS.**  
A: Verify that your RCS Agent status is **Launched** (not Draft or Sandbox). Draft agents can only deliver to test devices registered in the Vonage sandbox.

**Q: Identity Insights returns `UNAUTHORIZED` for some insights.**  
A: These insights require production Network Registry access. Register at [https://developer.vonage.com/en/getting-started-network/concepts/network-registry](https://developer.vonage.com/en/getting-started-network/concepts/network-registry) and request the specific insight from the relevant operator network.

**Q: The RCS Capability Check returns `country resolution failed`.**  
A: The internal Identity Insights call could not determine the country for the number. Use the **Country Code Override** field in Advanced to bypass the lookup and enter the ISO country code manually.

**Q: Webhook URLs are required but I have no inbound handler yet.**  
A: Enter a temporary placeholder such as `https://webhook.site/your-unique-id` to satisfy Vonage's validation, and replace it with your real handler later.

**Q: Can I use multiple Vonage Applications in the same Cognigy Agent?**  
A: Yes — create multiple Vonage Application (JWT) connections and select the appropriate one per node.

---

*Documentation version 5.0 — Vonage Cognigy Extension*

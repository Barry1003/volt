# WhatsApp for volt.

What works today, with no setup:

- **Complaints inbox** (Console > Complaints). Customers tap "Problem with this order?" or "Report a problem" and fill in a short form at `/help`. It lands in the inbox with an unread badge. Each customer gets a private page with the conversation.
- **Replies** open your own WhatsApp with the reply typed in and the customer's number filled in. You press send there. A copy is saved in the console and on the customer's page.
- **Order messages** are logged (Settings > WhatsApp > Recently sent, and in each order's drawer) as "not sent", so you can see what would go out.

What starts working once WhatsApp is connected (the steps below):

- Customers get WhatsApp messages when an order is placed, when it is out for delivery (rider name and delivery code) or ready for pickup, and when it is delivered. Each can be switched off in Settings > WhatsApp.
- Replies from the console go straight to the customer's WhatsApp, with sent, delivered and read ticks.
- Customers can message the shop's WhatsApp number. Their messages appear in the complaints inbox.
- You get a WhatsApp alert on your own phone when a new complaint starts.

## What you need

1. **A phone number for the shop's WhatsApp API.** Easiest: a new SIM that has never been on WhatsApp. It must receive an SMS or a call once, for the code. Once it is on the API, it can't be used in the WhatsApp app on a phone, so keep your own number for yourself and use it for alerts. (Meta's "coexistence" lets one number work in the WhatsApp Business app and the API together, but only through a Meta partner, so it is not covered here.)
2. **A Meta (Facebook) account** and a **Meta Business portfolio** at business.facebook.com, in the business's name.
3. **A payment card** added to the WhatsApp account in Meta Business, because template messages are charged per message delivered. Replies within 24 hours of a customer's own message are free. The Nigeria prices are on Meta's pricing page (developers.facebook.com > WhatsApp > Pricing).
4. **Business verification** in Meta Business settings (CAC certificate or a utility bill in the business name). It isn't needed to start, but without it Meta limits how many customers you can message a day and the display name can't be approved.

## Setting it up (about an hour, plus Meta's review)

1. Go to developers.facebook.com, **Create app**, pick the **Business** type (or "Connect with customers through WhatsApp"), and attach it to the business portfolio.
2. In the app, add **WhatsApp**. Under **API Setup**, add the shop's phone number, verify it with the code, and set the display name (for example "volt."). Note the **Phone number ID** and the **WhatsApp Business Account ID** shown there.
3. In business.facebook.com > Settings > **System users**, add a system user (Admin), give it the app and the WhatsApp account, and **Generate token** with `whatsapp_business_messaging` and `whatsapp_business_management`, set to never expire. This is the access token. Don't use the 24-hour token from the API Setup page.
4. In the app's **App settings > Basic**, copy the **App secret**.
5. Make up a long random **verify token** (any text, like a password).
6. In Vercel > the project > Settings > **Environment Variables**, add:

   | Name | Value |
   | --- | --- |
   | `WHATSAPP_TOKEN` | the system user token |
   | `WHATSAPP_PHONE_NUMBER_ID` | the phone number ID |
   | `WHATSAPP_BUSINESS_ACCOUNT_ID` | the WhatsApp Business Account ID |
   | `WHATSAPP_APP_SECRET` | the app secret |
   | `WHATSAPP_VERIFY_TOKEN` | the verify token you made up |
   | `NEXT_PUBLIC_BASE_URL` | the shop's address, like `https://voltt.store` (links in messages use it) |

   Then redeploy.
7. Submit the message templates to Meta, from a computer with the repo:

   ```
   WHATSAPP_TOKEN=... WHATSAPP_BUSINESS_ACCOUNT_ID=... npm run whatsapp:templates
   ```

   Run it again later to see if they're approved (usually minutes, at most a day). Their wording is in `lib/whatsapp-templates.ts` and in Settings > WhatsApp.
8. In the Meta app > WhatsApp > **Configuration**, set the webhook: Callback URL `https://<your site>/api/whatsapp/webhook` (Settings > WhatsApp shows it), Verify token = the one you made up. Then **subscribe** to the `messages` field.
9. In the console, Settings > WhatsApp should now say Connected twice. Enter your own WhatsApp number for complaint alerts, and save.
10. Switch the Meta app to **Live** mode (App Mode at the top of the app dashboard). In development mode it only messages numbers you add as testers.

## How it behaves

- WhatsApp only allows a business to start a conversation with an approved template. Free-form replies work only within 24 hours of the customer's last WhatsApp message. The console picks for you: a normal message inside 24 hours, otherwise the `volt_complaint_reply` template.
- If WhatsApp refuses a message (no WhatsApp on that number, template not approved yet, card declined), the console shows it as failed with Meta's reason. For "out for delivery", the customer gets an SMS instead when Termii is set up.
- Photos and voice notes from customers show as "[Photo]" or "[Voice note]" in the console. Open WhatsApp Manager to see them.

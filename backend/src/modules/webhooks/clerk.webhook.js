import express from "express";
import { Webhook } from "svix";
import { isDatabaseConnected, prisma } from "../../config/db.js";

const router = express.Router();

function getPrimaryEmail(data) {
  const emails = data.email_addresses || [];
  const primary = emails.find((e) => e.id === data.primary_email_address_id);
  return (primary || emails[0])?.email_address || null;
}

router.post(
  "/clerk",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    let event;
    try {
      const wh = new Webhook(process.env.CLERK_WEBHOOK_SECRET);
      event = wh.verify(req.body.toString(), {
        "svix-id": req.headers["svix-id"],
        "svix-timestamp": req.headers["svix-timestamp"],
        "svix-signature": req.headers["svix-signature"],
      });
    } catch (err) {
      return res.status(400).json({ error: "Invalid webhook signature" });
    }

    const { type, data } = event;

    if (!isDatabaseConnected) return res.status(200).json({ ok: true });

    try {
      if (type === "user.created" || type === "user.updated") {
        const email = getPrimaryEmail(data);
        if (!email) return res.status(200).json({ ok: true });

        const name =
          [data.first_name, data.last_name].filter(Boolean).join(" ") || null;

        await prisma.user.upsert({
          where: { clerkId: data.id },
          update: { email, name },
          create: { clerkId: data.id, email, name },
        });
      }

      if (type === "user.deleted") {
        await prisma.user.deleteMany({ where: { clerkId: data.id } });
      }

      return res.status(200).json({ ok: true });
    } catch (err) {
      console.error("Webhook error:", err);
      return res.status(500).json({ error: "Webhook handler failed" });
    }
  }
);

export default router;
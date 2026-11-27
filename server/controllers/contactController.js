import ContactMessage from "../models/ContactMessage.js";

/**
 * POST /api/contact
 */
export const createContactMessage = async (req, res, next) => {
  try {
    const { name, email, subject, message } = req.body;
    const savedMessage = await ContactMessage.create({
      name,
      email,
      subject,
      message,
    });

    res.status(201).json({
      message: "Thank you for contacting buzzTehlo! We will get back to you soon.",
      data: savedMessage,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/contact
 */
export const getContactMessages = async (req, res, next) => {
  try {
    const messages = await ContactMessage.find().sort({ createdAt: -1 });
    res.status(200).json({ count: messages.length, data: messages });
  } catch (error) {
    next(error);
  }
};

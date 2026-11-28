import ContactMessage from "../models/ContactMessage.js";

/**
 * POST /api/contact (Public)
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
 * GET /api/contact (Admin only)
 */
export const getContactMessages = async (_req, res, next) => {
  try {
    const messages = await ContactMessage.find().sort({ createdAt: -1 });
    res.status(200).json({ count: messages.length, data: messages });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/contact/:id/status (Admin only)
 */
export const updateContactStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const updated = await ContactMessage.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );

    if (!updated) {
      const error = new Error("Contact message not found");
      error.statusCode = 404;
      throw error;
    }

    res.status(200).json({ message: "Status updated", data: updated });
  } catch (error) {
    next(error);
  }
};

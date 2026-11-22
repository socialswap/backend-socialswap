const User = require('../models/user');
const { normalizePhone } = require('../utils/phone');

// The signed-in user's own numbers, so the site knows whether to ask for them
exports.getContactNumbers = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId || req.user._id).select('mobile whatsapp role').lean();
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.status(200).json({ success: true, mobile: user.mobile || '', whatsapp: user.whatsapp || '', role: user.role });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Could not load your numbers.' });
  }
};

// Saves mobile and WhatsApp numbers. WhatsApp falls back to the mobile number when left empty.
exports.saveContactNumbers = async (req, res) => {
  try {
    const mobile = normalizePhone(req.body?.mobile);
    if (!mobile) {
      return res.status(400).json({ success: false, field: 'mobile', message: 'Please enter a valid mobile number.' });
    }

    const whatsappInput = String(req.body?.whatsapp || '').trim();
    const whatsapp = whatsappInput ? normalizePhone(whatsappInput) : mobile;
    if (!whatsapp) {
      return res.status(400).json({ success: false, field: 'whatsapp', message: 'Please enter a valid WhatsApp number.' });
    }

    const user = await User.findByIdAndUpdate(
      req.user.userId || req.user._id,
      { mobile, whatsapp },
      { new: true }
    ).select('mobile whatsapp');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    res.status(200).json({ success: true, mobile: user.mobile, whatsapp: user.whatsapp });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Could not save your numbers. Please try again.' });
  }
};


const express = require('express');
const router = express.Router();
const QRCode = require('qrcode');
const { v4: uuidv4 } = require('uuid');
const Visitor = require('../models/Visitor');
const { protect, admin } = require('../middleware/auth');
const { registerVisitorSimple } = require('../controllers/visitorController');

const MAX_BASE64_LEN = 7_000_000; // ~5MB binary when base64 encoded
const VALID_PURPOSES = ['official', 'personal', 'interview', 'meeting', 'delivery', 'other'];

const validateVisitorPayload = (body) => {
  const errors = [];
  const { name, email, phone, purpose, personToMeet, photo, faceDescriptor, thumbprint, thumbprintTemplate } = body || {};
  if (!name || !email || !phone || !purpose || !personToMeet) {
    errors.push('name, email, phone, purpose and personToMeet are required');
  }
  if (purpose && !VALID_PURPOSES.includes(purpose)) {
    errors.push('purpose must be one of ' + VALID_PURPOSES.join(', '));
  }
  if (photo && photo.length > MAX_BASE64_LEN) {
    errors.push('photo is too large (max 5MB)');
  }
  if (thumbprint && thumbprint.length > MAX_BASE64_LEN) {
    errors.push('thumbprint image is too large (max 5MB)');
  }
  if (faceDescriptor && Array.isArray(faceDescriptor) && faceDescriptor.length > 256) {
    errors.push('faceDescriptor is malformed');
  }
  if (thumbprintTemplate && !Array.isArray(thumbprintTemplate)) {
    errors.push('thumbprintTemplate must be an array');
  }
  return errors;
};

router.get('/', protect, async (req, res) => {
  try {
    const visitors = await Visitor.find().sort({ createdAt: -1 });
    res.json(visitors);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/:id', protect, async (req, res) => {
  try {
    const visitor = await Visitor.findById(req.params.id);
    if (!visitor) {
      return res.status(404).json({ message: 'Visitor not found' });
    }
    res.json(visitor);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/', async (req, res) => {
  try {
    console.log('Received visitor data:', req.body);
    const { name, email, phone, aadharNumber, purpose, department, personToMeet, photo, faceDescriptor, thumbprint, thumbprintTemplate } = req.body;
    console.log('Destructured data:', { name, email, phone, purpose, personToMeet });

    const errors = validateVisitorPayload(req.body);
    if (errors.length) {
      return res.status(400).json({ message: errors.join('; ') });
    }

    const uniqueId = uuidv4();
    console.log('Generated uniqueId:', uniqueId);
    const qrCodeData = JSON.stringify({ id: uniqueId, visitorId: null });
    console.log('QR code data:', qrCodeData);
    const qrCodeImage = await QRCode.toDataURL(qrCodeData);
    console.log('QR code generated');

    const visitor = await Visitor.create({
      name,
      email,
      phone,
      aadharNumber,
      purpose,
      department,
      personToMeet,
      photo,
      faceDescriptor,
      thumbprint,
      thumbprintTemplate,
      qrCode: uniqueId,
      status: 'pending'
    });
    console.log('Visitor created:', visitor._id);

    const updatedQrCodeData = JSON.stringify({ id: uniqueId, visitorId: visitor._id });
    const updatedQrCodeImage = await QRCode.toDataURL(updatedQrCodeData);
    console.log('Updated QR code generated');

    visitor.qrCode = uniqueId;
    await visitor.save();
    console.log('Visitor saved');

    res.status(201).json({
      ...visitor.toObject(),
      qrCodeImage: updatedQrCodeImage
    });
  } catch (error) {
    console.error('Error in visitor creation:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/:id', protect, async (req, res) => {
  try {
    const visitor = await Visitor.findById(req.params.id);
    if (!visitor) {
      return res.status(404).json({ message: 'Visitor not found' });
    }
    const { name, email, phone, aadharNumber, purpose, department, personToMeet, status } = req.body;
    visitor.name = name || visitor.name;
    visitor.email = email || visitor.email;
    visitor.phone = phone || visitor.phone;
    visitor.aadharNumber = aadharNumber || visitor.aadharNumber;
    visitor.purpose = purpose || visitor.purpose;
    visitor.department = department || visitor.department;
    visitor.personToMeet = personToMeet || visitor.personToMeet;
    if (status) visitor.status = status;
    const updatedVisitor = await visitor.save();
    res.json(updatedVisitor);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/:id/approve', protect, admin, async (req, res) => {
  try {
    const visitor = await Visitor.findById(req.params.id);
    if (!visitor) {
      return res.status(404).json({ message: 'Visitor not found' });
    }
    visitor.status = 'approved';
    await visitor.save();
    res.json(visitor);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/:id/reject', protect, admin, async (req, res) => {
  try {
    const visitor = await Visitor.findById(req.params.id);
    if (!visitor) {
      return res.status(404).json({ message: 'Visitor not found' });
    }
    visitor.status = 'rejected';
    await visitor.save();
    res.json(visitor);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const visitor = await Visitor.findById(req.params.id);
    if (!visitor) {
      return res.status(404).json({ message: 'Visitor not found' });
    }
    await visitor.deleteOne();
    res.json({ message: 'Visitor removed' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/qr/:qrCode', protect, async (req, res) => {
  try {
    const visitor = await Visitor.findOne({ qrCode: req.params.qrCode });
    if (!visitor) {
      return res.status(404).json({ message: 'Visitor not found' });
    }
    res.json(visitor);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Lightweight registration endpoint used by the public visitor form
// Saves base64 image to disk and appends JSON record for demo purposes
router.post('/register', registerVisitorSimple);

module.exports = router;

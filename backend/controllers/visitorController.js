const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

// Lazily ensure storage locations exist
const uploadsDir = path.join(__dirname, '..', 'uploads');
const dataDir = path.join(__dirname, '..', 'data');
const dataFile = path.join(dataDir, 'visitors.json');

const ensureStorage = () => {
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(dataFile)) fs.writeFileSync(dataFile, '[]');
};

const saveBase64Image = (base64) => {
  const match = /^data:(image\/[^;]+);base64,(.+)$/i.exec(base64 || '');
  if (!match) throw new Error('Invalid base64 image payload');
  const mime = match[1];
  const ext = mime.split('/')[1] || 'jpg';
  const buffer = Buffer.from(match[2], 'base64');
  const filename = `${Date.now()}-${uuidv4()}.${ext}`;
  const filepath = path.join(uploadsDir, filename);
  fs.writeFileSync(filepath, buffer);
  return filepath;
};

exports.registerVisitorSimple = (req, res) => {
  try {
    ensureStorage();

    const { name, phone, email, purpose, personToMeet, aadharNumber, department, photo, thumbprint, faceDescriptor } = req.body || {};

    if (!name || !phone || !email || !purpose || !personToMeet || !photo || !thumbprint) {
      return res.status(400).json({
        message: 'name, phone, email, purpose, personToMeet, photo and thumbprint are required.'
      });
    }

    const photoPath = saveBase64Image(photo);
    const record = {
      id: uuidv4(),
      name,
      phone,
      email,
      purpose,
      personToMeet,
      aadharNumber,
      department,
      faceDescriptor,
      thumbprint,
      photoPath,
      createdAt: new Date().toISOString(),
    };

    const existing = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    existing.push(record);
    fs.writeFileSync(dataFile, JSON.stringify(existing, null, 2));

    return res.status(201).json({ success: true, visitor: record });
  } catch (error) {
    console.error('Visitor register error:', error);
    return res.status(500).json({ message: 'Failed to save visitor record.' });
  }
};

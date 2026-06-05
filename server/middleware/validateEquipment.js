/**
 * Validate equipment serial numbers and asset codes
 * Prevent injection attacks and data corruption
 */
export function validateEquipmentIdentifiers(req, res, next) {
  const { serialNumber, assetCode } = req.body;
  
  // Serial number: alphanumeric + dash/underscore, max 50 chars
  const serialRegex = /^[a-zA-Z0-9\-_]{1,50}$/;
  if (serialNumber && !serialRegex.test(serialNumber)) {
    return res.status(400).json({
      error: 'Invalid serial number format',
      details: 'Serial numbers must be alphanumeric with dashes/underscores, max 50 characters'
    });
  }
  
  // Asset code: uppercase alphanumeric, max 20 chars
  const assetRegex = /^[A-Z0-9]{1,20}$/;
  if (assetCode && !assetRegex.test(assetCode)) {
    return res.status(400).json({
      error: 'Invalid asset code format',
      details: 'Asset codes must be uppercase alphanumeric, max 20 characters'
    });
  }
  
  next();
}

export function validateEquipmentFields(req, res, next) {
  const { name, model, manufacturer } = req.body;
  
  if (name && (typeof name !== 'string' || name.length > 100)) {
    return res.status(400).json({ error: 'Invalid equipment name' });
  }
  
  if (model && (typeof model !== 'string' || model.length > 100)) {
    return res.status(400).json({ error: 'Invalid model' });
  }
  
  if (manufacturer && (typeof manufacturer !== 'string' || manufacturer.length > 100)) {
    return res.status(400).json({ error: 'Invalid manufacturer' });
  }
  
  next();
}

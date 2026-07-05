import mongoose from 'mongoose';

export const EQUIPMENT_STATUS = ['operational', 'maintenance', 'down', 'retired'];
export const EQUIPMENT_CATEGORIES = [
  'HVAC',
  'Electrical',
  'Plumbing',
  'Machinery',
  'Vehicles',
  'IT & Office',
  'Kitchen',
  'Safety',
  'Other',
];

const equipmentSchema = new mongoose.Schema(
  {
    organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    assetTag: { type: String, required: true, trim: true, maxlength: 40 },
    category: { type: String, enum: EQUIPMENT_CATEGORIES, default: 'Other' },
    status: { type: String, enum: EQUIPMENT_STATUS, default: 'operational', index: true },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    manufacturer: { type: String, trim: true, maxlength: 120, default: '' },
    model: { type: String, trim: true, maxlength: 120, default: '' },
    serialNumber: { type: String, trim: true, maxlength: 120, default: '' },
    purchaseDate: { type: Date },
    purchaseCost: { type: Number, min: 0 },
    notes: { type: String, maxlength: 2000, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

equipmentSchema.index({ organization: 1, assetTag: 1 }, { unique: true });

equipmentSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
  },
});

export const Equipment = mongoose.model('Equipment', equipmentSchema);

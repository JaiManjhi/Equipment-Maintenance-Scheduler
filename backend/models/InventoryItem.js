import mongoose from 'mongoose';

export const INVENTORY_CATEGORIES = [
  'Spare Parts',
  'Filters',
  'Lubricants',
  'Electrical',
  'Plumbing',
  'Tools',
  'Consumables',
  'Safety',
  'Other',
];

const inventoryItemSchema = new mongoose.Schema(
  {
    organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    sku: { type: String, required: true, trim: true, maxlength: 60 },
    category: { type: String, enum: INVENTORY_CATEGORIES, default: 'Other' },
    quantity: { type: Number, min: 0, default: 0 },
    minQuantity: { type: Number, min: 0, default: 0 },
    unitCost: { type: Number, min: 0, default: 0 },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    supplier: { type: String, trim: true, maxlength: 120, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

inventoryItemSchema.index({ organization: 1, sku: 1 }, { unique: true });

inventoryItemSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
  },
});

export const InventoryItem = mongoose.model('InventoryItem', inventoryItemSchema);

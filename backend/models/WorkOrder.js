import mongoose from 'mongoose';

export const WO_STATUS = ['open', 'in_progress', 'on_hold', 'completed', 'cancelled'];
export const WO_PRIORITY = ['low', 'medium', 'high', 'critical'];
export const WO_TYPE = ['preventive', 'corrective', 'inspection', 'emergency'];

const workOrderSchema = new mongoose.Schema(
  {
    organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    number: { type: String, required: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, maxlength: 4000, default: '' },
    type: { type: String, enum: WO_TYPE, default: 'corrective' },
    priority: { type: String, enum: WO_PRIORITY, default: 'medium', index: true },
    status: { type: String, enum: WO_STATUS, default: 'open', index: true },
    equipment: { type: mongoose.Schema.Types.ObjectId, ref: 'Equipment' },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    dueDate: { type: Date, index: true },
    completedAt: { type: Date },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

workOrderSchema.index({ organization: 1, number: 1 }, { unique: true });

workOrderSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
  },
});

export const WorkOrder = mongoose.model('WorkOrder', workOrderSchema);

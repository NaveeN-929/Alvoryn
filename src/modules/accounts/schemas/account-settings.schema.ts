import { Schema, model } from 'mongoose';

const accountSettingsSchema = new Schema(
  {
    accountId: { type: Number, required: true, index: true },
    preferences: {
      ticketing: {
        autoApprove: { type: Boolean, default: false }
      },
      branding: {
        primaryColor: { type: String, default: '#000000' }
      }
    }
  },
  {
    timestamps: true
  }
);

export const AccountSettingsModel = model('AccountSettings', accountSettingsSchema);


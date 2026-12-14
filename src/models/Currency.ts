import { model, Schema } from 'mongoose';

interface ICurrency {
  name: string;
  rate: number;
  rateSource?: string;
}

const Currency = new Schema<ICurrency>(
  {
    name: { type: String, required: true },
    rate: { type: Number, required: true },
    rateSource: { type: String },
  },
  { timestamps: true },
);

export default model<ICurrency>('Currency', Currency);

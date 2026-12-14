import { Document, Schema, model, mongo } from 'mongoose';

import { MethodsNumerical } from '../utils/Method';
import { hashPassword, comparePassword } from '../utils/hashAndComparePassword';

export interface IToken {
  symbol: string;
}

export type BluxUserId = string | number;

export interface IUser extends Document {
  name: string;
  logo?: string;
  email?: string;
  apiKey: string;
  /** Stellar G address assigned by Blux. Merchants do not choose it. */
  address: string;
  /** Blux project user id. Authenticated requests are checked against this id. */
  bluxUserId?: BluxUserId;
  password?: string;
  isAdmin: boolean;
  isVerified: boolean;
  isSubscribed: boolean;
  methods: MethodsNumerical;
  verificationToken?: string;
  verificationTokenExpiration?: number;
  resetPasswordToken?: string;
  resetPasswordTokenExpiration?: number;
  subscribeToken: string;
  minimumCancellableStreamDuration: number;
  matchPassword: (enteredPassword: string) => Promise<boolean>;
  authenticatorSecretKey?: string;
  isAuthenticatorEnable?: boolean;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true },
    logo: { type: String, required: false },
    address: { type: String, required: true, unique: true },
    bluxUserId: { type: Schema.Types.Union, of: [String, Number], unique: true, sparse: true },
    email: { type: String, required: false },
    apiKey: { type: String, required: true, unique: true },
    password: { type: String, required: false },
    isAdmin: { type: Boolean, required: false, default: false },
    isVerified: { type: Boolean, required: true, default: true },
    isSubscribed: { type: Boolean, required: true, default: true },
    methods: { type: Number, enum: [1, 2, 3, 4, 5, 6, 7], default: 1 },
    verificationToken: { type: String, required: false },
    verificationTokenExpiration: { type: Number, required: false },
    resetPasswordToken: { type: String, required: false },
    resetPasswordTokenExpiration: { type: Number, required: false },
    subscribeToken: { type: String, required: true },
    minimumCancellableStreamDuration: { type: Number, required: true },
    authenticatorSecretKey: { type: String, required: false },
    isAuthenticatorEnable: { type: Boolean, required: false },
  },
  { timestamps: true },
);

UserSchema.pre('save', async function () {
  if (this.isModified('email') && this.email) {
    this.email = this.email.toLowerCase();
  }

  if (this.isModified('password') && this.password) {
    this.password = await hashPassword(this.password);
  }
});

UserSchema.methods.matchPassword = async function (enteredPassword: string): Promise<boolean> {
  if (!this.password) {
    return false;
  }

  return comparePassword(enteredPassword, this.password);
};

const User = model<IUser>('User', UserSchema);

export const prepareUserIndexes = async () => {
  await User.init();

  const emailIndexes = (await User.listIndexes()).filter(
    (index) =>
      index.key.email === 1 &&
      Object.keys(index.key).length === 1 &&
      index.unique &&
      !index.partialFilterExpression,
  );
  const legacyEmailIndex = emailIndexes.find(
    (index) => index.name === 'email_1' && !index.sparse && !index.collation,
  );

  // Build the replacement before removing the old constraint on missing emails.
  if (!emailIndexes.some((index) => index.sparse && !index.collation)) {
    await User.collection.createIndex(
      { email: 1 },
      { name: 'email_unique_sparse', unique: true, sparse: true },
    );
  }

  if (legacyEmailIndex) {
    try {
      await User.collection.dropIndex(legacyEmailIndex.name);
    } catch (error) {
      // A concurrent startup may have already dropped the index.
      if (!(error instanceof mongo.MongoServerError) || error.code !== 27) {
        throw error;
      }
    }
  }
};

export default User;

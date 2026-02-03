import { getModelForClass, prop, index, modelOptions } from '@typegoose/typegoose';

@index({ transactionHash: 1, logIndex: 1 }, { unique: true })
@index({ integrator: 1, blockNumber: -1 })
@index({ blockNumber: -1 })
@modelOptions({
  schemaOptions: {
    collection: 'fees_collected_events',
    timestamps: true
  }
})
export class FeesCollectedEvent {
  @prop({ required: true, min: 0 })
  public chainId!: number;

  @prop({ required: true, min: 0 })
  public blockNumber!: number;

  @prop({ required: true })
  public blockHash!: string;

  @prop({ required: true })
  public transactionHash!: string;

  @prop({ required: true, min: 0 })
  public logIndex!: number;

  @prop({ required: true })
  public token!: string;

  @prop({ required: true, lowercase: true, match: /^0x[a-f0-9]{40}$/ })
  public integrator!: string; // Critical for API queries

  @prop({ required: true })
  public integratorFee!: string; // BigNumber as string

  @prop({ required: true })
  public lifiFee!: string; // BigNumber as string

  @prop({ default: false })
  public removed!: boolean; // For chain reorgs
}

export const FeesCollectedEventModel = getModelForClass(FeesCollectedEvent);
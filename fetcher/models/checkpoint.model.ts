import { getModelForClass, prop, index, modelOptions, ReturnModelType } from '@typegoose/typegoose';

@index({ key: 1 }, { unique: true })
@modelOptions({
  schemaOptions: {
    collection: 'checkpoints',
    timestamps: true
  }
})
export class Checkpoint {
  @prop({ required: true, unique: true })
  public key!: string;

  @prop({ required: true, min: 0 })
  public lastBlock!: number;

  @prop({ min: 0 })
  public lastEventBlock?: number;

  @prop({ default: Date })
  public updatedAt?: Date;
}

export const CheckpointModel: ReturnModelType<typeof Checkpoint> = getModelForClass(Checkpoint);
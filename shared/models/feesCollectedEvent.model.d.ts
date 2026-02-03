export declare class FeesCollectedEvent {
    chainId: number;
    blockNumber: number;
    blockHash: string;
    transactionHash: string;
    logIndex: number;
    token: string;
    integrator: string;
    integratorFee: string;
    lifiFee: string;
    removed: boolean;
}
export declare const FeesCollectedEventModel: import("@typegoose/typegoose").ReturnModelType<typeof FeesCollectedEvent, import("@typegoose/typegoose/lib/types").BeAnObject>;
//# sourceMappingURL=feesCollectedEvent.model.d.ts.map
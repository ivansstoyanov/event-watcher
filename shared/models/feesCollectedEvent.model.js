"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FeesCollectedEventModel = exports.FeesCollectedEvent = void 0;
const typegoose_1 = require("@typegoose/typegoose");
let FeesCollectedEvent = class FeesCollectedEvent {
};
exports.FeesCollectedEvent = FeesCollectedEvent;
__decorate([
    (0, typegoose_1.prop)({ required: true, min: 0 }),
    __metadata("design:type", Number)
], FeesCollectedEvent.prototype, "chainId", void 0);
__decorate([
    (0, typegoose_1.prop)({ required: true, min: 0 }),
    __metadata("design:type", Number)
], FeesCollectedEvent.prototype, "blockNumber", void 0);
__decorate([
    (0, typegoose_1.prop)({ required: true }),
    __metadata("design:type", String)
], FeesCollectedEvent.prototype, "blockHash", void 0);
__decorate([
    (0, typegoose_1.prop)({ required: true }),
    __metadata("design:type", String)
], FeesCollectedEvent.prototype, "transactionHash", void 0);
__decorate([
    (0, typegoose_1.prop)({ required: true, min: 0 }),
    __metadata("design:type", Number)
], FeesCollectedEvent.prototype, "logIndex", void 0);
__decorate([
    (0, typegoose_1.prop)({ required: true }),
    __metadata("design:type", String)
], FeesCollectedEvent.prototype, "token", void 0);
__decorate([
    (0, typegoose_1.prop)({ required: true, lowercase: true, match: /^0x[a-f0-9]{40}$/ }),
    __metadata("design:type", String)
], FeesCollectedEvent.prototype, "integrator", void 0);
__decorate([
    (0, typegoose_1.prop)({ required: true }),
    __metadata("design:type", String)
], FeesCollectedEvent.prototype, "integratorFee", void 0);
__decorate([
    (0, typegoose_1.prop)({ required: true }),
    __metadata("design:type", String)
], FeesCollectedEvent.prototype, "lifiFee", void 0);
__decorate([
    (0, typegoose_1.prop)({ default: false }),
    __metadata("design:type", Boolean)
], FeesCollectedEvent.prototype, "removed", void 0);
exports.FeesCollectedEvent = FeesCollectedEvent = __decorate([
    (0, typegoose_1.index)({ transactionHash: 1, logIndex: 1 }, { unique: true }),
    (0, typegoose_1.index)({ integrator: 1, blockNumber: -1 }),
    (0, typegoose_1.index)({ blockNumber: -1 }),
    (0, typegoose_1.modelOptions)({
        schemaOptions: {
            collection: 'fees_collected_events',
            timestamps: true
        }
    })
], FeesCollectedEvent);
exports.FeesCollectedEventModel = (0, typegoose_1.getModelForClass)(FeesCollectedEvent);
//# sourceMappingURL=feesCollectedEvent.model.js.map
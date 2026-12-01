import {
  Contract,
  Networks,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";

export const SOROBAN_TESTNET_DEPLOYMENT = {
  repo: "agentcredit",
  network: "Stellar Testnet",
  rpcUrl: "https://soroban-testnet.stellar.org",
  networkPassphrase: Networks.TESTNET,
  contractId: "CC4RVW4XLJESQOVWA2J2JPEHFWDD2VKA4AIUFDDY5YRSIFVZLGGDYTYM",
  tokenAddress: "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
  wasmHashHex: "5a2ce4cf4d8d577d93297a574f7d79c50410da69fa5159b567e0c29b7bfda1c8",
  explorerUrl: "https://stellar.expert/explorer/testnet/contract/CC4RVW4XLJESQOVWA2J2JPEHFWDD2VKA4AIUFDDY5YRSIFVZLGGDYTYM",
  verifiedTxs: {
  "initTx": "a41702d102a3c596b35817ba3bfafbad6bb0f7c21a251bee40cc5bc853f3612e",
  "openCreditLineTx": "731c1f5d98c585440967e696040346af57d32c28b3c74c33200cba2887a6df87",
  "drawdownTx": "780ce319f04d0bc95a5ee0c27b1dc022e744f3fb75dd00e596cf362668c73dc9",
  "repayTx": "ef164806d7f3e86953c473d085ae205b66bd7d904f1c07920df919767a2c216c"
},
} as const;

export class SorobanModuleClient {
  public readonly server: rpc.Server;
  public readonly contract: Contract;
  public readonly networkPassphrase: string;

  constructor(
    contractId: string = SOROBAN_TESTNET_DEPLOYMENT.contractId,
    rpcUrl: string = SOROBAN_TESTNET_DEPLOYMENT.rpcUrl,
    networkPassphrase: string = SOROBAN_TESTNET_DEPLOYMENT.networkPassphrase
  ) {
    this.server = new rpc.Server(rpcUrl);
    this.contract = new Contract(contractId);
    this.networkPassphrase = networkPassphrase;
  }

  public buildCallOperation(method: string, ...args: xdr.ScVal[]): xdr.Operation {
    return this.contract.call(method, ...args);
  }

  public async simulateRead<T = unknown>(
    callerPublicKey: string,
    method: string,
    ...args: xdr.ScVal[]
  ): Promise<T> {
    const account = await this.server.getAccount(callerPublicKey);
    const tx = new TransactionBuilder(account, {
      fee: "100000",
      networkPassphrase: this.networkPassphrase,
    })
      .addOperation(this.contract.call(method, ...args))
      .setTimeout(30)
      .build();

    const sim = await this.server.simulateTransaction(tx);
    if (rpc.Api.isSimulationError(sim)) {
      throw new Error(`Soroban simulation failed for ${method}: ${sim.error}`);
    }
    const retval = sim.result?.retval;
    return (retval ? scValToNative(retval) : undefined) as T;
  }

  public static address(addr: string): xdr.ScVal {
    return nativeToScVal(addr, { type: "address" });
  }
}

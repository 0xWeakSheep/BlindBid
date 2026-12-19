# BlindBid · A sealed auction

Two people want to bid on a print. Neither wants to reveal their price while the other can still change their mind. Each bidder deposits the same amount and submits a hash that commits them to a bid.

## Run an auction

1. Start the project with [the local launcher](../README.md#本地运行). Use **中文** to switch to Chinese and **EN** to switch back.
2. As Lin Zhou, select **Start auction**. Each deposit is 0.100 test ETH. A bid of 68 means 0.068 test ETH.
3. Switch to Xiaoman and seal a bid of 68. Save the receipt containing the amount and a random value. Switch to Lan, bid 85 and save that receipt separately.
4. Advance the test chain to the reveal phase. Reveal as Xiaoman and then as Lan. The contract checks each bid against its earlier hash.
5. Advance to settlement and select **Settle auction**. Lan wins at 0.085 ETH and can withdraw the remaining 0.015 ETH. Xiaoman can reclaim the full 0.100 ETH. Lin Zhou withdraws the sale proceeds.

## Rules worth testing

The highest valid bid wins. The first reveal breaks a tie. A bidder who misses the reveal pays 0.001 ETH to the seller. The print must be delivered separately.

Advancing time affects all auctions on this test chain. Demo accounts share browser storage. Keep receipts private and use only test funds.

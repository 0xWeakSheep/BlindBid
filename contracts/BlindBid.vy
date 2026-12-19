#pragma version 0.4.3

struct Auction:
    seller: address
    title: String[72]
    close: uint256
    finish: uint256
    total: uint256
    opened: uint256
    best: uint256
    winner: address
    settled: bool

event Committed:
    auction_id: indexed(uint256)
    bidder: indexed(address)
    digest: bytes32

event Opened:
    auction_id: indexed(uint256)
    bidder: indexed(address)
    bid: uint256

event Settled:
    auction_id: indexed(uint256)
    winner: address
    price: uint256

# A fixed deposit hides the bid. Unit = 0.001 test ETH.
UNIT: constant(uint256) = 10**15
BOND: public(constant(uint256)) = 100 * UNIT
count: public(uint256)
auctions: public(HashMap[uint256, Auction])
seals: public(HashMap[uint256, HashMap[address, bytes32]])
bids: public(HashMap[uint256, HashMap[address, uint256]])
withdrawn: public(HashMap[uint256, HashMap[address, bool]])

@external
def create(title: String[72], bidding: uint256, opening: uint256):
    assert len(title) > 0 and 10 <= bidding and bidding <= 604800
    assert 10 <= opening and opening <= 604800
    self.count += 1
    self.auctions[self.count] = Auction(seller=msg.sender, title=title, close=block.timestamp+bidding, finish=block.timestamp+bidding+opening, total=0, opened=0, best=0, winner=empty(address), settled=False)

@external
@payable
def commit(i: uint256, digest: bytes32):
    assert block.timestamp < self.auctions[i].close
    assert msg.sender != self.auctions[i].seller and msg.value == BOND
    assert digest != empty(bytes32) and self.seals[i][msg.sender] == empty(bytes32)
    self.seals[i][msg.sender] = digest
    self.auctions[i].total += 1
    log Committed(auction_id=i, bidder=msg.sender, digest=digest)

@external
def reveal(i: uint256, bid: uint256, salt: bytes32):
    assert self.auctions[i].close <= block.timestamp and block.timestamp < self.auctions[i].finish
    assert 1 <= bid and bid <= 100 and self.bids[i][msg.sender] == 0
    assert self.seals[i][msg.sender] == keccak256(abi_encode(chain.id, self, i, msg.sender, bid, salt))
    self.bids[i][msg.sender] = bid
    self.auctions[i].opened += 1
    if bid > self.auctions[i].best:
        self.auctions[i].best = bid
        self.auctions[i].winner = msg.sender
    log Opened(auction_id=i, bidder=msg.sender, bid=bid)

@external
def settle(i: uint256):
    assert i > 0 and i <= self.count and block.timestamp >= self.auctions[i].finish
    assert not self.auctions[i].settled
    self.auctions[i].settled = True
    log Settled(auction_id=i, winner=self.auctions[i].winner, price=self.auctions[i].best)

@view
@external
def credit(i: uint256, user: address) -> uint256:
    return self._credit(i, user)

@internal
@view
def _credit(i: uint256, user: address) -> uint256:
    a: Auction = self.auctions[i]
    if not a.settled or self.withdrawn[i][user]:
        return 0
    if user == a.seller:
        return (a.best + a.total - a.opened) * UNIT
    if self.seals[i][user] == empty(bytes32):
        return 0
    if user == a.winner:
        return BOND - a.best * UNIT
    if self.bids[i][user] == 0:
        return BOND - UNIT
    return BOND

@external
@nonreentrant
def withdraw(i: uint256):
    amount: uint256 = self._credit(i, msg.sender)
    assert amount > 0
    self.withdrawn[i][msg.sender] = True
    raw_call(msg.sender, b"", value=amount)

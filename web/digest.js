import { keccak256, encodeAbiParameters, parseAbiParameters } from 'viem'
export function digest(contract, id, account, bid, salt) {
  return keccak256(
    encodeAbiParameters(
      parseAbiParameters('uint256, address, uint256, address, uint256, bytes32'),
      [31337n, contract, BigInt(id), account, BigInt(bid), salt],
    ),
  )
}

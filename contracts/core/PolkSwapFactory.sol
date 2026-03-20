// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "../interfaces/IPolkSwapFactory.sol";
import "./PolkSwapPair.sol";

/// @title PolkSwapFactory - Creates and tracks PolkSwap trading pairs
/// @notice Factory contract for deploying new PolkSwapPair contracts via CREATE2
/// @dev No protocol fee mechanism -- all swap fees go directly to liquidity providers
contract PolkSwapFactory is IPolkSwapFactory {
    mapping(address => mapping(address => address)) public getPair;
    address[] public allPairs;

    /// @notice Creates a new trading pair for two tokens
    /// @param tokenA Address of the first token
    /// @param tokenB Address of the second token
    /// @return pair Address of the newly created PolkSwapPair contract
    function createPair(address tokenA, address tokenB) external returns (address pair) {
        require(tokenA != tokenB, "PolkSwap: IDENTICAL_ADDRESSES");
        (address token0, address token1) = tokenA < tokenB ? (tokenA, tokenB) : (tokenB, tokenA);
        require(token0 != address(0), "PolkSwap: ZERO_ADDRESS");
        require(getPair[token0][token1] == address(0), "PolkSwap: PAIR_EXISTS");

        bytes32 salt = keccak256(abi.encodePacked(token0, token1));
        PolkSwapPair newPair = new PolkSwapPair{salt: salt}();
        newPair.initialize(token0, token1);

        pair = address(newPair);
        getPair[token0][token1] = pair;
        getPair[token1][token0] = pair;
        allPairs.push(pair);
        emit PairCreated(token0, token1, pair, allPairs.length);
    }

    /// @notice Returns the total number of trading pairs created
    function allPairsLength() external view returns (uint256) {
        return allPairs.length;
    }
}

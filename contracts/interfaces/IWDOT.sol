// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "./IERC20.sol";

/// @title IWDOT - Wrapped DOT interface for PolkSwap
/// @notice Extends IERC20 with native token deposit/withdraw
interface IWDOT is IERC20 {
    function deposit() external payable;
    function withdraw(uint256 wad) external;
}

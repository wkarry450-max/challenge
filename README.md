# 🚀 NFT Challenge: 进阶版 NFT 市场与盲拍系统

这是一个基于 **Scaffold-ETH 2** 构建的进阶 NFT 项目，不仅包含了基础的 NFT 铸造和交易功能，还实现了**批量购买**、**出价系统**以及**基于 Commit-Reveal 方案的盲拍（Blind Auction）系统**。该项目展示了对 Solidity 高级特性、EVM 安全性、IPFS 集成以及复杂前端状态管理的深度理解。

## 🌟 项目亮点

- **智能合约安全与优化**：
  - **盲拍系统**：采用 Commit-Reveal 模式，有效防止链上出价被“截胡”（Front-running），并使用 **Pull-pattern (Withdrawal)** 模式处理退款，规避 DoS 风险。
  - **费用管理**：实现了完善的平台手续费分润机制，并修复了常见的合约余额管理漏洞，确保托管资金与平台收益严格隔离。
  - **Gas 优化**：针对批量操作和数据查询进行了逻辑优化。
- **功能完备的前端**：
  - **批量购买**：支持一键选中多个 NFT 并批量发起交易，提升用户体验。
  - **多维度筛选与排序**：支持按价格、卖家、合约地址筛选，以及多种排序方式。
  - **出价与议价**：完整的 Offer 系统，支持卖家接受或拒绝买家报价。
- **工程化实践**：
  - **高测试覆盖率**：针对核心交易逻辑、盲拍流程、手续费提取等关键路径编写了详尽的 Hardhat 测试用例。
  - **IPFS 集成**：利用 Pinata 存储 NFT 元数据，实现去中心化存储。
  - **CI/CD**：预配置 GitHub Actions 进行代码规范检查（Linting）。

## 🛠️ 技术栈

- **智能合约**: Solidity, Hardhat, OpenZeppelin
- **前端**: Next.js 14, React, Tailwind CSS, DaisyUI
- **Web3 工具**: Wagmi, Viem, RainbowKit, Scaffold-ETH Hooks
- **存储**: IPFS (Pinata)
- **语言**: TypeScript

## 🏗️ 架构设计

### 核心合约
- **`YourCollectible.sol`**: 扩展自 ERC721Enumerable 和 ERC721URIStorage，支持动态元数据。
- **`NFTMarketplace.sol`**: 市场的核心逻辑，包含：
  - `listNFT` / `buyNFT` / `cancelListing` / `updatePrice`
  - `makeOffer` / `acceptOffer` / `cancelOffer`
  - `createBlindAuction` / `commitBlindBid` / `revealBlindBid` / `finalizeBlindAuction`

### 盲拍机制说明
为了保证拍卖的公平性，本项目实现了盲拍机制：
1. **Commit 阶段**：出价人提交 `keccak256(amount, secret, bidder)` 的哈希值，不泄露真实价格。
2. **Reveal 阶段**：出价人提交真实金额和密钥，合约验证哈希。
3. **Finalize 阶段**：确定最高出价者。落标者的资金通过 `withdrawRefund` 函数自行领取，确保合约安全。

## 🚦 快速开始

### 1. 环境准备
确保已安装 Node.js (>= v18.17), Yarn 和 Git。

### 2. 安装依赖
```bash
yarn install
```

### 3. 运行本地开发环境
```bash
# 启动本地链
yarn chain

# 部署合约
yarn deploy

# 启动前端
yarn start
```

### 4. 运行测试
```bash
cd packages/hardhat
npx hardhat test test/NFTMarketplace.ts --network hardhat
```

## 📄 简历项目描述建议 (Resume Ready)

**项目名称：进阶去中心化 NFT 交易市场与盲拍系统**

- **项目描述**：基于 Solidity 和 Next.js 开发的全栈 DApp，支持 NFT 铸造、多维筛选交易、批量购买及公平拍卖机制。
- **核心贡献**：
  - 设计并实现基于 **Commit-Reveal 方案的盲拍系统**，解决公开拍卖中的抢跑（Front-running）问题，并利用 **Pull-payment 模式** 规避 DoS 攻击风险。
  - 优化合约逻辑，通过 **Typescript + Hardhat** 编写全覆盖测试用例，确保交易安全及手续费分摊逻辑准确，修复了托管资金管理的潜在漏洞。
  - 采用 **Next.js 14 + Wagmi/Viem** 构建高性能前端，实现复杂的**批量购买流水线**和动态元数据过滤，提升了大规模交互下的用户体验。
  - 集成 **IPFS/Pinata** 实现元数据去中心化存储，确保 NFT 资产的永久性与不可篡改性。

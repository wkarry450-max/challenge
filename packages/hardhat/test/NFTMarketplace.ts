import { ethers } from "hardhat";
import { expect } from "chai";
import { NFTMarketplace, YourCollectible } from "../typechain-types";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("NFTMarketplace", function () {
  let marketplace: NFTMarketplace;
  let nft: YourCollectible;
  let owner: HardhatEthersSigner;
  let seller: HardhatEthersSigner;
  let buyer: HardhatEthersSigner;
  let offerer: HardhatEthersSigner;

  const PRICE = ethers.parseEther("1");
  const FEE = 250n; // 2.5%

  beforeEach(async function () {
    [owner, seller, buyer, offerer] = await ethers.getSigners();

    const YourCollectible = await ethers.getContractFactory("YourCollectible");
    nft = await YourCollectible.deploy();
    await nft.waitForDeployment();

    const NFTMarketplace = await ethers.getContractFactory("NFTMarketplace");
    marketplace = await NFTMarketplace.deploy();
    await marketplace.waitForDeployment();

    // Mint an NFT for the seller
    await nft.mintItem(seller.address, "test-uri");
  });

  describe("Listing and Buying", function () {
    it("Should list and buy an NFT successfully", async function () {
      await nft.connect(seller).approve(await marketplace.getAddress(), 1);
      await marketplace.connect(seller).listNFT(await nft.getAddress(), 1, PRICE);

      const listing = await marketplace.listings(1);
      expect(listing.seller).to.equal(seller.address);
      expect(listing.price).to.equal(PRICE);
      expect(listing.active).to.be.true;

      const sellerBalanceBefore = await ethers.provider.getBalance(seller.address);
      
      await marketplace.connect(buyer).buyNFT(1, { value: PRICE });

      const sellerBalanceAfter = await ethers.provider.getBalance(seller.address);
      const fee = (PRICE * FEE) / 10000n;
      expect(sellerBalanceAfter - sellerBalanceBefore).to.equal(PRICE - fee);
      expect(await nft.ownerOf(1)).to.equal(buyer.address);
      
      const updatedListing = await marketplace.listings(1);
      expect(updatedListing.active).to.be.false;
    });

    it("Should fail if price is 0", async function () {
      await expect(
        marketplace.connect(seller).listNFT(await nft.getAddress(), 1, 0)
      ).to.be.revertedWith("Price must be greater than 0");
    });
  });

  describe("Offers", function () {
    beforeEach(async function () {
      await nft.connect(seller).approve(await marketplace.getAddress(), 1);
      await marketplace.connect(seller).listNFT(await nft.getAddress(), 1, PRICE);
    });

    it("Should make and accept an offer", async function () {
      const offerAmount = ethers.parseEther("0.8");
      const expiration = (await ethers.provider.getBlock("latest"))!.timestamp + 3600;

      await marketplace.connect(offerer).makeOffer(1, expiration, { value: offerAmount });

      const offers = await marketplace.getOffers(1);
      expect(offers.length).to.equal(1);
      expect(offers[0].offerer).to.equal(offerer.address);
      expect(offers[0].amount).to.equal(offerAmount);

      const sellerBalanceBefore = await ethers.provider.getBalance(seller.address);
      await marketplace.connect(seller).acceptOffer(1, 0);
      const sellerBalanceAfter = await ethers.provider.getBalance(seller.address);

      const fee = (offerAmount * FEE) / 10000n;
      // Use a small margin for gas or check changeEtherBalance
      expect(sellerBalanceAfter - sellerBalanceBefore).to.be.closeTo(
        offerAmount - fee,
        ethers.parseEther("0.01") // Allow for gas
      );
      expect(await nft.ownerOf(1)).to.equal(offerer.address);
    });
  });

  describe("Blind Auction", function () {
    const minBid = ethers.parseEther("0.1");
    const commitDuration = 3600;
    const revealDuration = 3600;

    it("Should run a full blind auction", async function () {
      await nft.connect(seller).approve(await marketplace.getAddress(), 1);
      await marketplace.connect(seller).createBlindAuction(
        await nft.getAddress(),
        1,
        minBid,
        commitDuration,
        revealDuration
      );

      const bidAmount = ethers.parseEther("0.5");
      const secret = ethers.encodeBytes32String("secret");
      const commitment = ethers.keccak256(
        ethers.AbiCoder.defaultAbiCoder().encode(
          ["uint256", "bytes32", "address"],
          [bidAmount, secret, offerer.address]
        )
      );

      // Commit
      await marketplace.connect(offerer).commitBlindBid(1, commitment);

      // Advance time to reveal phase
      await ethers.provider.send("evm_increaseTime", [commitDuration + 1]);
      await ethers.provider.send("evm_mine", []);

      // Reveal
      await marketplace.connect(offerer).revealBlindBid(1, bidAmount, secret, { value: bidAmount });

      // Advance time to end of reveal phase
      await ethers.provider.send("evm_increaseTime", [revealDuration + 1]);
      await ethers.provider.send("evm_mine", []);

      // Finalize
      const sellerBalanceBefore = await ethers.provider.getBalance(seller.address);
      await marketplace.connect(seller).finalizeBlindAuction(1);
      const sellerBalanceAfter = await ethers.provider.getBalance(seller.address);

      const fee = (bidAmount * FEE) / 10000n;
      expect(sellerBalanceAfter - sellerBalanceBefore).to.be.closeTo(
        bidAmount - fee,
        ethers.parseEther("0.01") // Allow for gas
      );
      expect(await nft.ownerOf(1)).to.equal(offerer.address);
    });
  });

  describe("Fee Management", function () {
    it("Should correctly track and withdraw fees", async function () {
      await nft.connect(seller).approve(await marketplace.getAddress(), 1);
      await marketplace.connect(seller).listNFT(await nft.getAddress(), 1, PRICE);
      await marketplace.connect(buyer).buyNFT(1, { value: PRICE });

      const fee = (PRICE * FEE) / 10000n;
      expect(await marketplace.accumulatedFees()).to.equal(fee);

      const ownerBalanceBefore = await ethers.provider.getBalance(owner.address);
      const tx = await marketplace.connect(owner).withdrawFees();
      const receipt = await tx.wait();
      const gasUsed = receipt!.gasUsed * receipt!.gasPrice;
      
      const ownerBalanceAfter = await ethers.provider.getBalance(owner.address);
      expect(ownerBalanceAfter - ownerBalanceBefore).to.equal(fee - gasUsed);
      expect(await marketplace.accumulatedFees()).to.equal(0n);
    });
  });
});

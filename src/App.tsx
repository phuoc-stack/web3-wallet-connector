import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import './App.css';

interface WalletState {
  address: string | null;
  balance: string | null;
  chainId: number | null;
  isConnecting: boolean;
  error: string | null;
}

function App() {
  const [wallet, setWallet] = useState<WalletState>({
    address: null,
    balance: null,
    chainId: null,
    isConnecting: false,
    error: null,
  });

  const isMetaMaskInstalled = () => {
    return typeof window.ethereum !== 'undefined';
  };

  const connectWallet = async () => {
    if (!isMetaMaskInstalled()) {
      setWallet(prev => ({
        ...prev,
        error: 'Please install MetaMask to use this application',
      }));
      return;
    }

    setWallet(prev => ({ ...prev, isConnecting: true, error: null }));

    try {
      const provider = new ethers.BrowserProvider(window.ethereum!);
      const accounts = await provider.send('eth_requestAccounts', []);
      const address = accounts[0];

      const balance = await provider.getBalance(address);
      const balanceInEth = ethers.formatEther(balance);

      const network = await provider.getNetwork();
      const chainId = Number(network.chainId);

      setWallet({
        address,
        balance: balanceInEth,
        chainId,
        isConnecting: false,
        error: null,
      });
    } catch (error: any) {
      setWallet(prev => ({
        ...prev,
        isConnecting: false,
        error: error.message || 'Failed to connect wallet',
      }));
    }
  };

  const disconnectWallet = () => {
    setWallet({
      address: null,
      balance: null,
      chainId: null,
      isConnecting: false,
      error: null,
    });
  };

  useEffect(() => {
    if (!isMetaMaskInstalled() || !window.ethereum) return;

    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts.length === 0) {
        disconnectWallet();
      } else if (accounts[0] !== wallet.address) {
        connectWallet();
      }
    };

    const handleChainChanged = () => {
      connectWallet();
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);
    window.ethereum.on('chainChanged', handleChainChanged);

    return () => {
      if (window.ethereum) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      }
    };
  }, [wallet.address]);

  const getNetworkName = (chainId: number | null): string => {
    const networks: Record<number, string> = {
      1: 'Ethereum Mainnet',
      5: 'Goerli Testnet',
      11155111: 'Sepolia Testnet',
      137: 'Polygon Mainnet',
      80001: 'Polygon Mumbai',
    };
    return chainId ? networks[chainId] || `Chain ID: ${chainId}` : 'Unknown';
  };

  const shortenAddress = (address: string): string => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            Web3 Wallet Connector
          </h1>
          <p className="text-gray-600">
            Connect your MetaMask wallet to get started
          </p>
        </div>

        {!wallet.address ? (
          <div className="space-y-4">
            <button
              onClick={connectWallet}
              disabled={wallet.isConnecting}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-6 rounded-lg transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {wallet.isConnecting ? 'Connecting...' : 'Connect Wallet'}
            </button>

            {wallet.error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                {wallet.error}
              </div>
            )}

            {!isMetaMaskInstalled() && (
              <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg text-sm">
                <p className="font-semibold mb-1">MetaMask Not Detected</p>
                <p>
                  Install MetaMask from{' '}
                  <a
                    href="https://metamask.io"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    metamask.io
                  </a>
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-lg p-6 text-white">
              <p className="text-sm opacity-90 mb-1">Connected Address</p>
              <p className="text-lg font-mono font-semibold mb-4">
                {shortenAddress(wallet.address)}
              </p>
              
              <p className="text-sm opacity-90 mb-1">Balance</p>
              <p className="text-3xl font-bold">
                {parseFloat(wallet.balance || '0').toFixed(4)} ETH
              </p>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Network</span>
                <span className="font-semibold text-gray-800">
                  {getNetworkName(wallet.chainId)}
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(wallet.address || '');
                  alert('Address copied to clipboard!');
                }}
                className="w-full bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold py-2 px-4 rounded-lg transition duration-200"
              >
                Copy Address
              </button>

              <button
                onClick={disconnectWallet}
                className="w-full bg-red-50 hover:bg-red-100 text-red-600 font-semibold py-2 px-4 rounded-lg transition duration-200"
              >
                Disconnect
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
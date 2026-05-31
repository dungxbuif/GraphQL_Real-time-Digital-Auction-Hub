import { gql, useMutation, useQuery } from '@apollo/client';
import {
  AlertTriangle,
  CheckCircle,
  Coins,
  Flame,
  History, Lock, LogOut,
  Play,
  Search,
  Sparkles,
  Square
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';

// --- GraphQL Operations ---
const LOGIN_MUTATION = gql`
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      accessToken
      user {
        id
        email
        displayName
        roles
      }
    }
  }
`;

const REGISTER_MUTATION = gql`
  mutation Register($input: RegisterInput!) {
    register(input: $input) {
      accessToken
      user {
        id
        email
        displayName
        roles
      }
    }
  }
`;

const ME_QUERY = gql`
  query Me {
    me {
      id
      email
      displayName
      roles
    }
  }
`;

const GET_AUCTIONS = gql`
  query GetAuctions {
    auctionsList(first: 20) {
      edges {
        node {
          id
          status
          currentPrice
          minBidIncrement
          currentWinnerId
          bidCount
          createdAt
          item {
            title
            description
            startingPrice
          }
        }
      }
    }
  }
`;

const GET_BID_HISTORY = gql`
  query GetBidHistory($auctionId: ID!, $first: Int!) {
    auctionBidHistory(auctionId: $auctionId, first: $first) {
      edges {
        node {
          id
          amount
          accepted
          bidder {
            id
          }
          createdAt
        }
      }
    }
  }
`;

const PLACE_BID_MUTATION = gql`
  mutation PlaceBid($input: PlaceBidInput!) {
    placeBid(input: $input) {
      currentPrice
      minimumNextBid
      code
      bid {
        id
        amount
        accepted
        createdAt
      }
    }
  }
`;

// Helper for countdown simulation
function formatCountdown() {
  const now = Date.now();
  const timePeriod = 1000 * 60 * 60 * 4; // 4 hours cycle
  const timeDiff = timePeriod - (now % timePeriod);
  
  const hours = Math.floor(timeDiff / (1000 * 60 * 60));
  const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((timeDiff % (1000 * 60)) / 1000);
  const ms = Math.floor((timeDiff % 1000) / 10);
  
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
}

export default function App() {
  const [selectedAuctionId, setSelectedAuctionId] = useState<string>('a0000000-0000-0000-0000-000000000003');
  const [bidAmount, setBidAmount] = useState<string>('');
  const [authTab, setAuthTab] = useState<'login' | 'register' | 'preseeded'>('preseeded');
  const [token, setToken] = useState<string | null>(localStorage.getItem('accessToken'));
  
  // Custom auth states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Auto-Simulation panel states
  const [simActive, setSimActive] = useState(false);
  const [simLogs, setSimLogs] = useState<string[]>(['[System] Simulation ready. Click "Start Simulation" to execute lists + loops + Math.random() concurrent gateway bidding.']);
  const [simSpeed, setSimSpeed] = useState(2000); // 2 seconds default
  const simIntervalRef = useRef<any>(null);
  const consoleBottomRef = useRef<HTMLDivElement | null>(null);

  // Pre-seeded lists of users for dynamic multi-persona testing
  const PRESEEDED_USERS = [
    { email: 'bidder@example.com', name: 'Bidder Joe', desc: 'Main Bidder Fixture' },
    { email: 'seller@example.com', name: 'Seller Doe', desc: 'Main Seller Fixture' },
    ...Array.from({ length: 13 }, (_, i) => {
      const idx = i + 3;
      return { email: `user_${idx}@example.com`, name: `Dynamic Bidder ${idx}`, desc: `Dynamic DB User #${idx}` };
    })
  ];

  // --- GraphQL Hooks ---
  const { data: meData, refetch: refetchMe } = useQuery(ME_QUERY, {
    skip: !token,
  });

  const { data: auctionsData, refetch: refetchAuctions } = useQuery(GET_AUCTIONS, {
    pollInterval: 3000, // Refresh auction cards list every 3s
  });

  const { data: historyData, refetch: refetchHistory } = useQuery(GET_BID_HISTORY, {
    variables: { auctionId: selectedAuctionId, first: 15 },
    skip: !selectedAuctionId,
    pollInterval: 1500, // Keep leaderboard high frequency
  });

  const [loginMutation, { loading: loginLoading }] = useMutation(LOGIN_MUTATION);
  const [registerMutation, { loading: registerLoading }] = useMutation(REGISTER_MUTATION);
  const [placeBidMutation, { loading: placeBidLoading }] = useMutation(PLACE_BID_MUTATION);

  // Decoded current User info
  const currentUser = meData?.me;

  // Selected Auction details
  const selectedAuction = auctionsData?.auctionsList?.edges?.find(
    (e: any) => e.node.id === selectedAuctionId
  )?.node;

  // --- Clock update effect ---
  const [clockString, setClockString] = useState<string>('00:00:00.00');
  useEffect(() => {
    const timer = setInterval(() => {
      setClockString(formatCountdown());
    }, 80);
    return () => clearInterval(timer);
  }, [selectedAuctionId]);

  // --- Scroll simulation log terminal ---
  useEffect(() => {
    consoleBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [simLogs]);

  // --- Autoplay Simulation core logic ---
  // Demonstrates lists, loops, and Math.random() directly against the gateway
  useEffect(() => {
    if (simActive) {
      const runSimulationTick = async () => {
        try {
          if (!auctionsData?.auctionsList?.edges?.length) return;

          // 1. Filter open auctions to choose from
          const openAuctions = auctionsData.auctionsList.edges.filter(
            (e: any) => e.node.status === 'OPEN'
          );
          if (!openAuctions.length) {
            setSimLogs(prev => [...prev, `[System Alert] No active OPEN auctions found for simulation.`]);
            setSimActive(false);
            return;
          }

          // 2. Select a random open auction
          const randomAuctionEdge = openAuctions[Math.floor(Math.random() * openAuctions.length)];
          const targetAuction = randomAuctionEdge.node;

          // 3. Select a random pre-seeded user
          const randomUser = PRESEEDED_USERS[Math.floor(Math.random() * PRESEEDED_USERS.length)];

          // 4. Calculate a mathematically valid bid with random increment scaling
          const minIncrement = targetAuction.minBidIncrement || 10.0;
          const currentPrice = targetAuction.currentPrice || 100.0;
          const multiplier = 1 + Math.floor(Math.random() * 3); // 1x to 3x minimum increment
          const finalBidAmount = currentPrice + (minIncrement * multiplier);

          setSimLogs(prev => [
            ...prev,
            `[SIMULATOR] Selected user "${randomUser.name}" to bid on "${targetAuction.item.title}"...`
          ]);

          // A. Log in via separate HTTP request to gateway to simulate unique federated session
          const loginRes = await fetch('http://localhost:4000/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              query: `
                mutation SimLogin($email: String!, $password: String!) {
                  login(input: { email: $email, password: $password }) {
                    accessToken
                  }
                }
              `,
              variables: { email: randomUser.email, password: 'password123' }
            })
          });
          const loginJson = await loginRes.json();
          if (loginJson.errors) {
            throw new Error(`Auth failed: ${loginJson.errors[0].message}`);
          }
          const simUserToken = loginJson.data.login.accessToken;

          // B. Place bid atomically through the Apollo Router gateway
          const idempotencyKey = `sim-key-${targetAuction.id}-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
          const bidRes = await fetch('http://localhost:4000/', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${simUserToken}`
            },
            body: JSON.stringify({
              query: `
                mutation SimPlaceBid($auctionId: ID!, $amount: Float!, $key: String!) {
                  placeBid(input: { auctionId: $auctionId, amount: $amount, idempotencyKey: $key }) {
                    currentPrice
                    minimumNextBid
                    code
                    bid {
                      id
                      amount
                      accepted
                    }
                  }
                }
              `,
              variables: { 
                auctionId: targetAuction.id, 
                amount: parseFloat(finalBidAmount.toFixed(2)), 
                key: idempotencyKey 
              }
            })
          });
          const bidJson = await bidRes.json();
          
          if (bidJson.errors) {
            setSimLogs(prev => [
              ...prev,
              `[SIMULATOR] GATEWAY REJECTED bid from "${randomUser.name}" on "${targetAuction.item.title}": ${bidJson.errors[0].message}`
            ]);
            return;
          }

          const payload = bidJson.data.placeBid;
          if (payload.code) {
            setSimLogs(prev => [
              ...prev,
              `[SIMULATOR] TRANSACTION DECLINED: "${randomUser.name}" bid $${finalBidAmount} -> Code: ${payload.code}`
            ]);
          } else {
            setSimLogs(prev => [
              ...prev,
              `[SIMULATOR] SUCCESS: "${randomUser.name}" placed bid of $${finalBidAmount} on "${targetAuction.item.title}"!`
            ]);
            // Instantly refetch queries to update UI
            refetchAuctions();
            if (targetAuction.id === selectedAuctionId) {
              refetchHistory();
            }
          }
        } catch (err: any) {
          setSimLogs(prev => [...prev, `[SIMULATOR ERROR] Thread exception: ${err.message}`]);
        }
      };

      // Run immediately and setup interval
      runSimulationTick();
      simIntervalRef.current = setInterval(runSimulationTick, simSpeed);
    }

    return () => {
      if (simIntervalRef.current) {
        clearInterval(simIntervalRef.current);
        simIntervalRef.current = null;
      }
    };
  }, [simActive, auctionsData, simSpeed, selectedAuctionId]);

  // --- Auth Handlers ---
  const handlePreseededLogin = async (emailStr: string) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const { data } = await loginMutation({
        variables: { input: { email: emailStr, password: 'password123' } }
      });
      const jwt = data.login.accessToken;
      localStorage.setItem('accessToken', jwt);
      setToken(jwt);
      setSuccessMessage(`Welcome back, ${data.login.user.displayName}! Successfully authenticated.`);
      refetchMe();
      refetchAuctions();
      refetchHistory();
    } catch (err: any) {
      setErrorMessage(err.message || 'Authentication failed.');
    }
  };

  const handleCustomLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const { data } = await loginMutation({
        variables: { input: { email, password } }
      });
      const jwt = data.login.accessToken;
      localStorage.setItem('accessToken', jwt);
      setToken(jwt);
      setSuccessMessage(`Welcome back, ${data.login.user.displayName}!`);
      refetchMe();
      refetchAuctions();
      refetchHistory();
    } catch (err: any) {
      setErrorMessage(err.message || 'Invalid credentials.');
    }
  };

  const handleCustomRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const { data } = await registerMutation({
        variables: { input: { email, password, displayName } }
      });
      const jwt = data.register.accessToken;
      localStorage.setItem('accessToken', jwt);
      setToken(jwt);
      setSuccessMessage(`Account created successfully! Hello ${data.register.user.displayName}.`);
      refetchMe();
      refetchAuctions();
      refetchHistory();
    } catch (err: any) {
      setErrorMessage(err.message || 'Registration failed.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('accessToken');
    setToken(null);
    setSuccessMessage('Logged out successfully.');
    // Trigger reloading
    window.location.reload();
  };

  // --- Bid Submission Handler ---
  const handlePlaceBid = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    if (!token) {
      setErrorMessage('You must be logged in to place bids.');
      return;
    }
    const val = parseFloat(bidAmount);
    if (isNaN(val) || val <= 0) {
      setErrorMessage('Please enter a valid positive number.');
      return;
    }

    try {
      const idempotencyKey = `manual-bid-${selectedAuctionId}-${Date.now()}`;
      const { data } = await placeBidMutation({
        variables: {
          input: {
            auctionId: selectedAuctionId,
            amount: val,
            idempotencyKey,
          }
        }
      });
      
      const payload = data.placeBid;
      if (payload.code) {
        setErrorMessage(`Bid declined: ${payload.code}`);
      } else {
        setSuccessMessage(`Congratulations! Your bid of $${payload.bid.amount} was accepted!`);
        setBidAmount('');
        refetchAuctions();
        refetchHistory();
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'An error occurred while placing the bid.');
    }
  };

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '24px' }}>
      
      {/* Header Panel */}
      <header className="glass-panel" style={{ padding: '20px 24px', marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '32px', height: '32px', background: 'var(--color-primary)', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Flame size={20} color="#0b1326" />
            </div>
            <h1 style={{ fontSize: '20px', fontWeight: 800 }}>ANTIGRAVITY REAL-TIME AUCTION HUB</h1>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--color-on-surface-variant)', marginTop: '4px' }}>
            Apollo Federation v2 Gateway • NextJS Subgraphs • Go Bidding Engine • Pessimistic Concurrency
          </p>
        </div>

        {/* Current Auth Status */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {currentUser ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'flex-end' }}>
                  <span className="pulse-dot"></span>
                  <span style={{ fontSize: '14px', fontWeight: 600 }}>{currentUser.displayName}</span>
                </div>
                <div style={{ display: 'flex', gap: '4px', marginTop: '2px', justifyContent: 'flex-end' }}>
                  {currentUser.roles.map((role: string) => (
                    <span key={role} style={{ 
                      fontSize: '9px', 
                      background: role === 'SELLER' ? 'rgba(77, 142, 255, 0.15)' : 'rgba(78, 222, 163, 0.15)',
                      color: role === 'SELLER' ? 'var(--color-primary)' : 'var(--color-success)',
                      border: `1px solid ${role === 'SELLER' ? 'var(--color-primary)' : 'var(--color-success)'}`,
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontWeight: 700
                    }}>
                      {role}
                    </span>
                  ))}
                </div>
              </div>
              <button onClick={handleLogout} className="btn btn-secondary" style={{ padding: '8px 12px' }}>
                <LogOut size={15} />
                Logout
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '6px', fontSize: '13px', color: 'var(--color-on-surface-variant)' }}>
              <Lock size={15} />
              <span>Not logged in (Unauthenticated sandbox mode)</span>
            </div>
          )}
        </div>
      </header>

      {/* Auth Modal Overlay when not logged in */}
      {!currentUser && (
        <section className="glass-panel" style={{ padding: '32px', marginBottom: '24px', maxWidth: '680px', margin: '0 auto 24px' }}>
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <Sparkles size={36} color="var(--color-primary)" style={{ margin: '0 auto 12px' }} />
            <h2 style={{ fontSize: '22px' }}>Federated Identity Terminal</h2>
            <p style={{ color: 'var(--color-on-surface-variant)', fontSize: '14px', marginTop: '6px' }}>
              Authenticate below using our dynamic one-click credentials or supply a custom user account.
            </p>
          </div>

          <div style={{ display: 'flex', borderBottom: '1px solid var(--color-border)', marginBottom: '24px' }}>
            <button 
              onClick={() => setAuthTab('preseeded')}
              style={{ 
                flex: 1, padding: '12px', background: 'transparent', border: 'none', 
                color: authTab === 'preseeded' ? 'var(--color-primary)' : 'var(--color-on-surface-variant)',
                borderBottom: authTab === 'preseeded' ? '2px solid var(--color-primary)' : 'none',
                fontWeight: 600, cursor: 'pointer'
              }}
            >
              🚀 Pre-seeded Identities (One-Click)
            </button>
            <button 
              onClick={() => setAuthTab('login')}
              style={{ 
                flex: 1, padding: '12px', background: 'transparent', border: 'none', 
                color: authTab === 'login' ? 'var(--color-primary)' : 'var(--color-on-surface-variant)',
                borderBottom: authTab === 'login' ? '2px solid var(--color-primary)' : 'none',
                fontWeight: 600, cursor: 'pointer'
              }}
            >
              Sign In
            </button>
            <button 
              onClick={() => setAuthTab('register')}
              style={{ 
                flex: 1, padding: '12px', background: 'transparent', border: 'none', 
                color: authTab === 'register' ? 'var(--color-primary)' : 'var(--color-on-surface-variant)',
                borderBottom: authTab === 'register' ? '2px solid var(--color-primary)' : 'none',
                fontWeight: 600, cursor: 'pointer'
              }}
            >
              Register Account
            </button>
          </div>

          {errorMessage && (
            <div style={{ background: 'rgba(255, 84, 81, 0.1)', border: '1px solid var(--color-error)', color: 'var(--color-error)', padding: '12px 16px', borderRadius: '6px', marginBottom: '20px', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertTriangle size={18} />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div style={{ background: 'rgba(78, 222, 163, 0.1)', border: '1px solid var(--color-success)', color: 'var(--color-success)', padding: '12px 16px', borderRadius: '6px', marginBottom: '20px', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle size={18} />
              <span>{successMessage}</span>
            </div>
          )}

          {authTab === 'preseeded' && (
            <div>
              <p style={{ fontSize: '13px', color: 'var(--color-on-surface-variant)', marginBottom: '16px' }}>
                Select an account below. These exist natively in the database via the rich seeder loop.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', maxHeight: '280px', overflowY: 'auto', paddingRight: '4px' }}>
                {PRESEEDED_USERS.map((u) => (
                  <button 
                    key={u.email}
                    onClick={() => handlePreseededLogin(u.email)}
                    className="glass-panel"
                    style={{ 
                      padding: '12px', textAlign: 'left', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '4px',
                      background: 'rgba(255, 255, 255, 0.02)'
                    }}
                  >
                    <span style={{ fontSize: '14px', fontWeight: 700, color: '#ffffff' }}>{u.name}</span>
                    <span style={{ fontSize: '11px', color: 'var(--color-primary)' }}>{u.email}</span>
                    <span style={{ fontSize: '10px', color: 'var(--color-on-surface-variant)' }}>{u.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {authTab === 'login' && (
            <form onSubmit={handleCustomLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', marginBottom: '6px', fontWeight: 600 }}>Email Address</label>
                <input 
                  type="email" required className="input-field" placeholder="you@example.com"
                  value={email} onChange={e => setEmail(e.target.value)}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', marginBottom: '6px', fontWeight: 600 }}>Password</label>
                <input 
                  type="password" required className="input-field" placeholder="••••••••"
                  value={password} onChange={e => setPassword(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }} disabled={loginLoading}>
                {loginLoading ? 'Authenticating...' : 'Sign In to Gateway'}
              </button>
            </form>
          )}

          {authTab === 'register' && (
            <form onSubmit={handleCustomRegister} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', marginBottom: '6px', fontWeight: 600 }}>Full Name</label>
                <input 
                  type="text" required className="input-field" placeholder="Alice Vance"
                  value={displayName} onChange={e => setDisplayName(e.target.value)}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', marginBottom: '6px', fontWeight: 600 }}>Email Address</label>
                <input 
                  type="email" required className="input-field" placeholder="alice@example.com"
                  value={email} onChange={e => setEmail(e.target.value)}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', marginBottom: '6px', fontWeight: 600 }}>Password</label>
                <input 
                  type="password" required className="input-field" placeholder="••••••••"
                  value={password} onChange={e => setPassword(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }} disabled={registerLoading}>
                {registerLoading ? 'Creating Session...' : 'Create Account'}
              </button>
            </form>
          )}
        </section>
      )}

      {/* Main Dashboard Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px', alignItems: 'start' }}>
        
        {/* LEFT COLUMN: Discovery Catalog & Simulation Engine */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Active Auctions Discovery Panel */}
          <section className="glass-panel" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <h2 style={{ fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Coins size={20} color="var(--color-primary)" />
                  Discover Live Auctions
                </h2>
                <p style={{ fontSize: '13px', color: 'var(--color-on-surface-variant)', marginTop: '2px' }}>
                  Select an active auction below to load details, place bids, and view real-time logs.
                </p>
              </div>
              <button onClick={() => refetchAuctions()} className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }}>
                Refresh Cards
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '12px', maxHeight: '480px', overflowY: 'auto', paddingRight: '4px' }}>
              {auctionsData?.auctionsList?.edges?.map((edge: any) => {
                const a = edge.node;
                const isSelected = a.id === selectedAuctionId;
                const isLive = a.status === 'OPEN';
                return (
                  <div 
                    key={a.id}
                    onClick={() => setSelectedAuctionId(a.id)}
                    className="glass-panel"
                    style={{ 
                      padding: '16px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      borderColor: isSelected ? 'var(--color-primary)' : isLive ? 'var(--color-border)' : 'rgba(255, 255, 255, 0.05)',
                      background: isSelected ? 'rgba(77, 142, 255, 0.04)' : isLive ? 'rgba(23, 31, 51, 0.4)' : 'rgba(23, 31, 51, 0.1)',
                      opacity: isLive ? 1 : 0.6,
                      boxShadow: isSelected ? '0 0 16px rgba(77, 142, 255, 0.15)' : 'none'
                    }}
                  >
                    <div style={{ flex: 1, paddingRight: '16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {isLive ? (
                          <span style={{ fontSize: '10px', background: 'rgba(78, 222, 163, 0.1)', color: 'var(--color-success)', border: '1px solid var(--color-success)', padding: '2px 6px', borderRadius: '4px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <span className="pulse-dot"></span> LIVE
                          </span>
                        ) : (
                          <span style={{ fontSize: '10px', background: 'rgba(255,255,255,0.05)', color: 'var(--color-on-surface-variant)', border: '1px solid var(--color-border)', padding: '2px 6px', borderRadius: '4px', fontWeight: 600 }}>
                            CLOSED
                          </span>
                        )}
                        <span style={{ fontSize: '10px', color: 'var(--color-on-surface-variant)', fontFamily: 'var(--font-mono)' }}>
                          ID: ...{a.id.substring(24)}
                        </span>
                      </div>
                      <h3 style={{ fontSize: '16px', marginTop: '8px', color: '#ffffff' }}>{a.item.title}</h3>
                      <p style={{ fontSize: '12px', color: 'var(--color-on-surface-variant)', marginTop: '4px', lineClamp: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {a.item.description}
                      </p>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '11px', color: 'var(--color-on-surface-variant)' }}>CURRENT HIGH</div>
                      <div style={{ fontSize: '18px', fontWeight: 700, color: isLive ? 'var(--color-success)' : '#ffffff', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
                        ${a.currentPrice.toFixed(2)}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--color-on-surface-variant)', marginTop: '4px' }}>
                        {a.bidCount} bids placed
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Autoplay Bidding Simulator Panel */}
          <section className="glass-panel" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h2 style={{ fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Play size={20} color="var(--color-success)" />
                  Gateway Concurrency Simulator
                </h2>
                <p style={{ fontSize: '13px', color: 'var(--color-on-surface-variant)', marginTop: '2px' }}>
                  Launches rapid, concurrent bidding processes using lists, for-loops, and Math.random() directly against port 4000.
                </p>
              </div>
              <button 
                onClick={() => setSimActive(!simActive)}
                className="btn"
                style={{ 
                  background: simActive ? 'var(--color-error)' : 'var(--color-success)',
                  color: '#0b1326',
                  boxShadow: simActive ? '0 0 12px var(--color-error-glow)' : '0 0 12px var(--color-success-glow)'
                }}
              >
                {simActive ? <Square size={16} /> : <Play size={16} />}
                {simActive ? 'Stop Simulation' : 'Start Simulation'}
              </button>
            </div>

            {/* Simulation controls */}
            <div style={{ display: 'flex', gap: '16px', background: 'rgba(0,0,0,0.2)', padding: '12px 16px', borderRadius: '6px', marginBottom: '16px', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '12px', color: 'var(--color-on-surface-variant)' }}>Simulation Frequency:</span>
                <select 
                  value={simSpeed}
                  onChange={e => setSimSpeed(parseInt(e.target.value))}
                  style={{ background: 'var(--color-background)', border: '1px solid var(--color-border)', color: '#ffffff', borderRadius: '4px', padding: '4px 8px', outline: 'none' }}
                  disabled={simActive}
                >
                  <option value={1000}>Rapid Burst (1.0s)</option>
                  <option value={2000}>High Load (2.0s)</option>
                  <option value={4000}>Standard Flow (4.0s)</option>
                </select>
              </div>
              <div style={{ fontSize: '11px', color: 'var(--color-success)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span className={simActive ? 'pulse-dot' : ''} style={{ background: simActive ? 'var(--color-success)' : 'gray' }}></span>
                {simActive ? 'ACTIVE SIMULATION BROADCASTING' : 'IDLE'}
              </div>
            </div>

            {/* Monospaced Log Console */}
            <div style={{ 
              background: '#040814', border: '1px solid var(--color-border)', borderRadius: '6px', 
              padding: '12px', height: '160px', overflowY: 'auto', 
              fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--color-success)',
              lineHeight: '1.6'
            }}>
              {simLogs.map((log, index) => (
                <div key={index} style={{ borderBottom: '1px solid rgba(255,255,255,0.01)', paddingBottom: '4px', marginBottom: '4px' }}>
                  <span style={{ color: 'rgba(78, 222, 163, 0.4)' }}>&gt;</span> {log}
                </div>
              ))}
              <div ref={consoleBottomRef} />
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Live Bidding Room & Leaderboard */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {selectedAuction ? (
            <>
              {/* Bidding Room Details Card */}
              <section className="glass-panel" style={{ padding: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                  <div>
                    <h2 style={{ fontSize: '20px', color: '#ffffff' }}>{selectedAuction.item.title}</h2>
                    <span style={{ fontSize: '11px', color: 'var(--color-on-surface-variant)', display: 'block', marginTop: '4px' }}>
                      Ref Auction ID: {selectedAuction.id}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                    <div style={{ fontSize: '11px', color: 'var(--color-on-surface-variant)' }}>AUCTION TIMER</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '18px', fontWeight: 700, color: 'var(--color-error)', marginTop: '2px', letterSpacing: '0.05em' }}>
                      {clockString}
                    </div>
                  </div>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '6px', marginBottom: '20px', border: '1px solid var(--color-border)' }}>
                  <p style={{ fontSize: '14px', lineHeight: '1.5', color: 'var(--color-on-surface-variant)' }}>
                    {selectedAuction.item.description}
                  </p>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '16px', borderTop: '1px solid var(--color-border)', paddingTop: '16px' }}>
                    <div>
                      <span style={{ fontSize: '11px', color: 'var(--color-on-surface-variant)' }}>STARTING PRICE</span>
                      <div style={{ fontSize: '16px', fontWeight: 600, color: '#ffffff', marginTop: '2px', fontFamily: 'var(--font-mono)' }}>
                        ${selectedAuction.item.startingPrice.toFixed(2)}
                      </div>
                    </div>
                    <div>
                      <span style={{ fontSize: '11px', color: 'var(--color-on-surface-variant)' }}>MIN BID INCREMENT</span>
                      <div style={{ fontSize: '16px', fontWeight: 600, color: 'var(--color-primary)', marginTop: '2px', fontFamily: 'var(--font-mono)' }}>
                        +${selectedAuction.minBidIncrement.toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Place Bid Interactive Form */}
                <div>
                  <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Coins size={16} color="var(--color-success)" />
                    Interactive Bidding Console
                  </h3>

                  {errorMessage && (
                    <div style={{ background: 'rgba(255, 84, 81, 0.1)', border: '1px solid var(--color-error)', color: 'var(--color-error)', padding: '12px 16px', borderRadius: '6px', marginBottom: '16px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <AlertTriangle size={16} />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  {successMessage && (
                    <div style={{ background: 'rgba(78, 222, 163, 0.1)', border: '1px solid var(--color-success)', color: 'var(--color-success)', padding: '12px 16px', borderRadius: '6px', marginBottom: '16px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <CheckCircle size={16} />
                      <span>{successMessage}</span>
                    </div>
                  )}

                  {selectedAuction.status === 'OPEN' ? (
                    <form onSubmit={handlePlaceBid}>
                      
                      {/* Price Metrics Info */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '12px', marginBottom: '16px' }}>
                        <div style={{ background: 'rgba(78, 222, 163, 0.05)', border: '1px solid rgba(78, 222, 163, 0.15)', padding: '12px', borderRadius: '6px' }}>
                          <span style={{ fontSize: '11px', color: 'var(--color-success)' }}>CURRENT PRICE</span>
                          <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--color-success)', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
                            ${selectedAuction.currentPrice.toFixed(2)}
                          </div>
                        </div>

                        <div style={{ background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--color-border)', padding: '12px', borderRadius: '6px' }}>
                          <span style={{ fontSize: '11px', color: 'var(--color-on-surface-variant)' }}>MIN NEXT BID</span>
                          <div style={{ fontSize: '20px', fontWeight: 800, color: '#ffffff', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
                            ${(selectedAuction.currentPrice + selectedAuction.minBidIncrement).toFixed(2)}
                          </div>
                        </div>
                      </div>

                      {/* Custom Bid input field with $ prefix */}
                      <div style={{ marginBottom: '16px' }}>
                        <label style={{ display: 'block', fontSize: '12px', marginBottom: '6px', fontWeight: 600, color: 'var(--color-on-surface-variant)' }}>YOUR BID VALUE</label>
                        <div className="input-field-prefix-wrapper">
                          <span className="input-field-prefix">$</span>
                          <input 
                            type="number" 
                            step="0.01" 
                            required 
                            placeholder={(selectedAuction.currentPrice + selectedAuction.minBidIncrement).toFixed(2)}
                            className="input-field input-field-with-prefix font-mono"
                            value={bidAmount}
                            onChange={e => setBidAmount(e.target.value)}
                            disabled={!currentUser}
                          />
                        </div>
                        {currentUser && bidAmount && parseFloat(bidAmount) < (selectedAuction.currentPrice + selectedAuction.minBidIncrement) && (
                          <div style={{ color: 'var(--color-error)', fontSize: '11px', marginTop: '6px', fontWeight: 500 }}>
                            ⚠️ Warning: Amount is lower than the minimum allowed next bid.
                          </div>
                        )}
                      </div>

                      <button 
                        type="submit" 
                        className="btn btn-primary" 
                        style={{ width: '100%', padding: '14px' }}
                        disabled={placeBidLoading || !currentUser}
                      >
                        {placeBidLoading ? (
                          'Locking transaction...'
                        ) : !currentUser ? (
                          'Authenticate to Place Bid'
                        ) : (
                          `Place Valid Bid (Authorize Transaction)`
                        )}
                      </button>
                    </form>
                  ) : (
                    <div style={{ background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--color-border)', borderRadius: '6px', padding: '24px', textAlign: 'center' }}>
                      <Lock size={28} color="var(--color-on-surface-variant)" style={{ margin: '0 auto 8px' }} />
                      <div style={{ fontWeight: 700, fontSize: '15px' }}>Bidding Portal Closed</div>
                      <p style={{ fontSize: '12px', color: 'var(--color-on-surface-variant)', marginTop: '4px' }}>
                        This auction has ended. Check the catalog for live items.
                      </p>
                    </div>
                  )}
                </div>
              </section>

              {/* Leaderboard Bid History Feed */}
              <section className="glass-panel" style={{ padding: '24px' }}>
                <h2 style={{ fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                  <History size={18} color="var(--color-primary)" />
                  Real-time Bids Leaderboard
                </h2>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '280px', overflowY: 'auto', paddingRight: '4px' }}>
                  {historyData?.auctionBidHistory?.edges?.length > 0 ? (
                    historyData.auctionBidHistory.edges.map((edge: any, idx: number) => {
                      const b = edge.node;
                      const isHighBid = idx === 0 && b.accepted;
                      return (
                        <div 
                          key={b.id} 
                          className="glass-panel"
                          style={{ 
                            padding: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                            borderColor: isHighBid ? 'var(--color-success)' : 'var(--color-border)',
                            background: isHighBid ? 'rgba(78, 222, 163, 0.03)' : 'rgba(23, 31, 51, 0.3)',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div style={{ 
                              width: '8px', height: '8px', borderRadius: '50%',
                              backgroundColor: b.accepted ? 'var(--color-success)' : 'var(--color-error)'
                            }}></div>
                            <div>
                              <div style={{ fontSize: '13px', fontWeight: 700, color: '#ffffff' }}>
                                Bidder ID: ...{b.bidder.id.substring(24)}
                              </div>
                              <div style={{ fontSize: '11px', color: 'var(--color-on-surface-variant)', marginTop: '2px' }}>
                                {b.createdAt.includes('T') ? b.createdAt.substring(11, 19) : b.createdAt} • {b.accepted ? 'Accepted' : 'Rejected'}
                              </div>
                            </div>
                          </div>

                          <div style={{ textAlign: 'right' }}>
                            <div style={{ 
                              fontSize: '15px', fontWeight: 800, fontFamily: 'var(--font-mono)',
                              color: isHighBid ? 'var(--color-success)' : b.accepted ? '#ffffff' : 'var(--color-error)'
                            }}>
                              ${b.amount.toFixed(2)}
                            </div>
                            {isHighBid && (
                              <span style={{ fontSize: '9px', background: 'var(--color-success)', color: '#0b1326', padding: '1px 4px', borderRadius: '2px', fontWeight: 800 }}>
                                HIGH BID
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div style={{ padding: '24px', textAlign: 'center', color: 'var(--color-on-surface-variant)', fontSize: '13px' }}>
                      No bids have been recorded yet for this item.
                    </div>
                  )}
                </div>
              </section>
            </>
          ) : (
            <div className="glass-panel" style={{ padding: '40px 24px', textAlign: 'center' }}>
              <Search size={32} style={{ margin: '0 auto 12px', color: 'var(--color-on-surface-variant)' }} />
              <h3 style={{ fontSize: '16px' }}>Select an Auction</h3>
              <p style={{ fontSize: '13px', color: 'var(--color-on-surface-variant)', marginTop: '4px' }}>
                Please choose a card from the catalog to load the digital bidding workspace.
              </p>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}

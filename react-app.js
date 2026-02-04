import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom';

const customStyles = {
  root: {
    '--bg-color': '#273024',
    '--bg-lighter': '#2E392B',
    '--text-color': '#F0F2F0',
    '--text-muted': '#9CA899',
    '--border-color': 'rgba(240, 242, 240, 0.2)',
    '--accent-color': '#F0F2F0',
    '--radius-pill': '999px',
    '--radius-sm': '4px',
    '--space-xs': '4px',
    '--space-sm': '12px',
    '--space-md': '24px',
    '--space-lg': '32px',
    '--space-xl': '64px',
    '--font-family': "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    '--font-size-base': '14px',
    '--font-size-lg': '18px',
    '--font-size-xl': '24px'
  }
};

const NavItem = ({ item, isActive, onClick }) => {
  return (
    <li 
      className={`nav-item ${isActive ? 'active' : ''}`}
      onClick={onClick}
      style={{
        padding: 'var(--space-md)',
        borderBottom: '1px solid var(--border-color)',
        cursor: 'pointer',
        transition: 'background 0.2s',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-sm)',
        backgroundColor: isActive ? 'rgba(255,255,255,0.05)' : 'transparent'
      }}
      onMouseEnter={(e) => {
        if (!isActive) e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.03)';
      }}
      onMouseLeave={(e) => {
        if (!isActive) e.currentTarget.style.backgroundColor = 'transparent';
      }}
    >
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr auto',
        gap: 'var(--space-sm)'
      }}>
        <span style={{
          fontSize: '11px',
          fontWeight: 500,
          lineHeight: 1.4,
          color: 'var(--text-muted)'
        }}>{item.category} · {item.phase}</span>
        <span style={{
          fontFamily: "'SF Mono', 'Monaco', monospace",
          fontSize: '12px',
          color: 'var(--text-muted)'
        }}>{item.time}</span>
      </div>
      <div style={{
        fontSize: '16px',
        lineHeight: 1.4
      }}>{item.title}</div>
    </li>
  );
};

const MessageBlock = ({ meta, content, isUser }) => {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '100px 1fr',
      gap: 'var(--space-md)',
      paddingBottom: 'var(--space-lg)',
      borderBottom: '1px solid rgba(255,255,255,0.05)'
    }}>
      <div style={{
        fontSize: '11px',
        color: 'var(--text-muted)',
        textTransform: 'uppercase',
        paddingTop: '4px'
      }}>{meta}</div>
      <div style={{
        fontSize: '15px',
        lineHeight: 1.6,
        color: '#E0E2E0'
      }}>
        {content}
      </div>
    </div>
  );
};

const WorkflowPhaseToggle = ({ phases, activePhase, onPhaseChange }) => {
  return (
    <div style={{
      display: 'flex',
      gap: '1px',
      background: 'var(--border-color)',
      padding: 0,
      borderRadius: 'var(--radius-pill)',
      overflow: 'hidden',
      border: '1px solid var(--border-color)'
    }}>
      {phases.map((phase, index) => (
        <div
          key={index}
          onClick={() => onPhaseChange(index)}
          style={{
            background: activePhase === index ? 'var(--text-color)' : 'var(--bg-color)',
            padding: '8px 24px',
            fontSize: '12px',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            cursor: 'pointer',
            transition: 'all 0.2s',
            color: activePhase === index ? 'var(--bg-color)' : 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontWeight: activePhase === index ? 500 : 400
          }}
          onMouseEnter={(e) => {
            if (activePhase !== index) e.currentTarget.style.color = 'var(--text-color)';
          }}
          onMouseLeave={(e) => {
            if (activePhase !== index) e.currentTarget.style.color = 'var(--text-muted)';
          }}
        >
          {phase}
        </div>
      ))}
    </div>
  );
};

const Dashboard = () => {
  const [activeWorkflow, setActiveWorkflow] = useState(0);
  const [activePhase, setActivePhase] = useState(0);
  const [inputValue, setInputValue] = useState('');
  const [messages, setMessages] = useState([
    {
      meta: 'SYSTEM',
      content: (
        <>
          <p style={{ marginBottom: '12px' }}>I've analyzed the technical requirements for the vector search integration. Based on your current stack (PostgreSQL), I recommend using <strong>pgvector</strong> for similarity search.</p>
          <p style={{ marginBottom: '12px' }}>Here is a proposed schema update plan:</p>
          <div style={{
            background: 'rgba(0,0,0,0.2)',
            padding: 'var(--space-md)',
            borderRadius: '4px',
            fontFamily: "'SF Mono', monospace",
            fontSize: '13px',
            border: '1px solid var(--border-color)',
            marginTop: '12px'
          }}>
{`ALTER TABLE documents 
ADD COLUMN embedding vector(1536);

CREATE INDEX ON documents 
USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);`}
          </div>
        </>
      )
    },
    {
      meta: 'YOU',
      content: (
        <p style={{ marginBottom: '12px' }}>That looks correct. How will this impact query latency for the existing 5M rows? Should we implement a background worker for the embedding generation?</p>
      )
    },
    {
      meta: 'SYSTEM',
      content: (
        <>
          <p style={{ marginBottom: '12px' }}>Yes, generating embeddings for 5M rows synchronously would cause significant downtime. I've drafted a plan for an asynchronous worker pattern.</p>
          <p style={{ marginBottom: '12px' }}><strong>Proposed Architecture:</strong></p>
          <ul style={{ paddingLeft: '20px', marginBottom: '12px' }}>
            <li style={{ marginBottom: '4px' }}>1. Trigger on row update/insert</li>
            <li style={{ marginBottom: '4px' }}>2. Push job to Redis queue</li>
            <li style={{ marginBottom: '4px' }}>3. Worker processes embedding via OpenAI API</li>
            <li style={{ marginBottom: '4px' }}>4. Update `embedding` column</li>
          </ul>
          <p style={{ marginTop: '16px', color: 'var(--text-muted)', fontSize: '13px' }}>Shall I move this plan to the <strong>Build</strong> phase?</p>
        </>
      )
    }
  ]);

  const workflows = [
    {
      category: 'FINTECH',
      phase: 'PLAN',
      time: '11:42 AM',
      title: 'Vector Search Integration'
    },
    {
      category: 'CORE',
      phase: 'REVIEW',
      time: 'YESTERDAY',
      title: 'Authentication Rewrite v2'
    },
    {
      category: 'ANALYTICS',
      phase: 'BUILD',
      time: '19 APRIL',
      title: 'Real-time Data Pipeline'
    },
    {
      category: 'UI KIT',
      phase: 'FEEDBACK',
      time: '12 APRIL',
      title: 'Design System Token Updates'
    },
    {
      category: 'GROWTH',
      phase: 'PLAN',
      time: '10 APRIL',
      title: 'Onboarding Flow Optimization'
    }
  ];

  const phases = ['1. Plan', '2. Build', '3. Review', '4. Feedback'];

  const handleSendMessage = () => {
    if (inputValue.trim()) {
      setMessages([...messages, {
        meta: 'YOU',
        content: <p style={{ marginBottom: '12px' }}>{inputValue}</p>
      }]);
      setInputValue('');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSendMessage();
    }
  };

  return (
    <div style={{
      ...customStyles.root,
      display: 'grid',
      gridTemplateColumns: '320px 1fr',
      height: '100vh',
      backgroundColor: 'var(--bg-color)',
      color: 'var(--text-color)',
      fontFamily: 'var(--font-family)',
      fontSize: 'var(--font-size-base)',
      overflow: 'hidden'
    }}>
      <nav style={{
        backgroundColor: 'var(--bg-color)',
        borderRight: '1px solid var(--border-color)',
        display: 'flex',
        flexDirection: 'column',
        overflowY: 'auto'
      }}>
        <div style={{
          padding: 'var(--space-md)',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <span style={{
            fontSize: '11px',
            fontWeight: 500,
            lineHeight: 1.4,
            color: 'var(--text-muted)'
          }}>WORKSPACE</span>
          <span style={{
            fontSize: '20px',
            letterSpacing: '-0.03em'
          }}>Aloniq</span>
        </div>

        <ul style={{ listStyle: 'none' }}>
          {workflows.map((workflow, index) => (
            <NavItem
              key={index}
              item={workflow}
              isActive={activeWorkflow === index}
              onClick={() => setActiveWorkflow(index)}
            />
          ))}
        </ul>

        <div style={{ marginTop: 'auto', padding: '24px' }}>
          <button 
            style={{
              width: '100%',
              background: 'transparent',
              border: '1px solid var(--border-color)',
              color: 'var(--text-color)',
              borderRadius: 'var(--radius-pill)',
              padding: '8px 20px',
              fontSize: '12px',
              cursor: 'pointer',
              transition: 'all 0.2s',
              whiteSpace: 'nowrap'
            }}
            onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--text-color)'}
            onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border-color)'}
          >
            New Feature Plan
          </button>
        </div>
      </nav>

      <main style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        backgroundColor: 'var(--bg-color)'
      }}>
        <header style={{
          padding: 'var(--space-md) var(--space-lg)',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{
              fontSize: '11px',
              fontWeight: 500,
              lineHeight: 1.4,
              color: 'var(--text-muted)',
              marginBottom: '4px'
            }}>ACTIVE WORKFLOW</span>
            <span style={{
              fontSize: '16px',
              lineHeight: 1.4
            }}>{workflows[activeWorkflow].title}</span>
          </div>

          <WorkflowPhaseToggle 
            phases={phases}
            activePhase={activePhase}
            onPhaseChange={setActivePhase}
          />

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{
              fontSize: '11px',
              fontWeight: 500,
              lineHeight: 1.4,
              color: 'var(--text-muted)',
              marginRight: '12px'
            }}>TEAM: DESIGN</span>
            <button style={{
              background: 'transparent',
              border: '1px solid var(--border-color)',
              color: 'var(--text-color)',
              borderRadius: 'var(--radius-pill)',
              padding: '8px 20px',
              fontSize: '12px',
              cursor: 'pointer',
              transition: 'all 0.2s',
              whiteSpace: 'nowrap'
            }}
            onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--text-color)'}
            onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border-color)'}
            >Share</button>
          </div>
        </header>

        <div style={{
          flexGrow: 1,
          overflowY: 'auto',
          padding: 0,
          display: 'flex',
          flexDirection: 'column'
        }}>
          <div style={{
            maxWidth: '900px',
            margin: '0 auto',
            width: '100%',
            padding: 'var(--space-lg)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-lg)',
            flexGrow: 1
          }}>
            {messages.map((message, index) => (
              <MessageBlock
                key={index}
                meta={message.meta}
                content={message.content}
                isUser={message.meta === 'YOU'}
              />
            ))}
          </div>
        </div>

        <div style={{
          borderTop: '1px solid var(--border-color)',
          padding: 'var(--space-md) var(--space-lg)',
          display: 'flex',
          justifyContent: 'center',
          background: 'var(--bg-color)'
        }}>
          <div style={{
            maxWidth: '900px',
            width: '100%',
            position: 'relative',
            display: 'flex',
            gap: 'var(--space-sm)'
          }}>
            <input 
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Refine the plan or proceed to Build phase..."
              style={{
                width: '100%',
                background: 'transparent',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-pill)',
                padding: '12px 24px',
                color: 'var(--text-color)',
                fontFamily: 'var(--font-family)',
                fontSize: '14px',
                outline: 'none',
                transition: 'border-color 0.2s'
              }}
              onFocus={(e) => e.currentTarget.style.borderColor = 'var(--text-color)'}
              onBlur={(e) => e.currentTarget.style.borderColor = 'var(--border-color)'}
            />
            <button 
              onClick={handleSendMessage}
              style={{
                position: 'absolute',
                right: '6px',
                top: '6px',
                padding: '6px 16px',
                background: 'var(--text-color)',
                color: 'var(--bg-color)',
                border: '1px solid var(--text-color)',
                borderRadius: 'var(--radius-pill)',
                fontSize: '12px',
                cursor: 'pointer',
                transition: 'all 0.2s',
                whiteSpace: 'nowrap'
              }}
            >Send</button>
          </div>
        </div>
      </main>
    </div>
  );
};

const App = () => {
  return (
    <Router basename="/">
      <Routes>
        <Route path="/" element={<Dashboard />} />
      </Routes>
    </Router>
  );
};

export default App;
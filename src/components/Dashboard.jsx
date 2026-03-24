import React from 'react';

const Dashboard = ({ user, onLogout, onNavigate }) => {
  const styles = {
    container: {
      minHeight: '100vh',
      width: '100%',
      background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      padding: '20px',
      boxSizing: 'border-box',
    },
    
    header: {
      background: 'rgba(255, 255, 255, 0.95)',
      backdropFilter: 'blur(20px)',
      borderRadius: '15px',
      padding: '20px 30px',
      marginBottom: '30px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      boxShadow: '0 10px 30px rgba(0, 0, 0, 0.1)',
    },
    
    welcome: {
      fontSize: '1.5rem',
      fontWeight: '700',
      color: '#2d3748',
      margin: 0,
    },
    
    userEmail: {
      fontSize: '0.9rem',
      color: '#718096',
      margin: '5px 0 0 0',
    },
    
    logoutButton: {
      background: 'linear-gradient(135deg, #667eea, #764ba2)',
      color: 'white',
      border: 'none',
      padding: '12px 24px',
      fontSize: '0.95rem',
      fontWeight: '600',
      borderRadius: '8px',
      cursor: 'pointer',
      transition: 'all 0.3s ease',
    },
    
    mainContent: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
      gap: '25px',
      maxWidth: '1200px',
      margin: '0 auto',
    },
    
    card: {
      background: 'rgba(255, 255, 255, 0.95)',
      backdropFilter: 'blur(20px)',
      borderRadius: '15px',
      padding: '30px',
      boxShadow: '0 15px 35px rgba(0, 0, 0, 0.1)',
      border: '1px solid rgba(255, 255, 255, 0.3)',
      transition: 'all 0.3s ease',
    },
    
    cardTitle: {
      fontSize: '1.3rem',
      fontWeight: '700',
      color: '#2d3748',
      marginBottom: '15px',
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
    },
    
    cardContent: {
      color: '#4a5568',
      lineHeight: '1.6',
    },
    
    icon: {
      width: '40px',
      height: '40px',
      borderRadius: '50%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: '18px',
      color: 'white',
    },
    
    challengeButton: {
      background: 'linear-gradient(135deg, #f093fb, #f5576c)',
      color: 'white',
      border: 'none',
      padding: '12px 20px',
      fontSize: '0.95rem',
      fontWeight: '600',
      borderRadius: '8px',
      cursor: 'pointer',
      marginTop: '15px',
      transition: 'all 0.3s ease',
      transform: 'translateY(0)',
    },
    
    comingSoon: {
      background: 'linear-gradient(135deg, #ffeaa7, #fab1a0)',
      color: '#2d3748',
      padding: '8px 16px',
      borderRadius: '20px',
      fontSize: '0.8rem',
      fontWeight: '600',
      display: 'inline-block',
      marginTop: '10px',
    }
  };

  const handleNavigation = (action) => {
    console.log('Dashboard navigation:', action);
    switch(action) {
      case 'View Challenges':
        onNavigate('challenges');
        break;
      case 'Manage Portfolio':
        console.log('Portfolio coming soon!');
        break;
      case 'Join Community':
        console.log('Community coming soon!');
        break;
      case 'Start Learning':
        console.log('Learning Hub coming soon!');
        break;
      case 'Admin Panel': // NEW CASE FOR ADMIN PANEL
        onNavigate('adminDashboard');
        break;
      default:
        console.log('Unknown action:', action);
    }
  };

  // Define dashboard cards
  const dashboardCards = [
    {
      title: 'Current Challenges',
      icon: '🎨',
      iconBg: 'linear-gradient(135deg, #667eea, #764ba2)',
      content: 'You have active design challenges waiting for you. Complete them to earn points and showcase your skills.',
      action: 'View Challenges',
      clickable: true
    },
    {
      title: 'Your Portfolio',
      icon: '📁',
      iconBg: 'linear-gradient(135deg, #f093fb, #f5576c)',
      content: 'Showcase your best design work. Track your completed projects and build your online presence.',
      action: 'Manage Portfolio',
      clickable: false
    },
    {
      title: 'Community',
      icon: '🤝',
      iconBg: 'linear-gradient(135deg, #a8edea, #fed6e3)',
      content: 'Connect with other designers, share feedback, and collaborate on exciting projects.',
      action: 'Join Community',
      clickable: false
    },
    {
      title: 'Learning Hub',
      icon: '📚',
      iconBg: 'linear-gradient(135deg, #ffeaa7, #fab1a0)',
      content: 'Access tutorials, design resources, and tips from industry professionals to level up.',
      action: 'Start Learning',
      clickable: false
    }
  ];

  // Add Admin Panel card conditionally
  if (user && user.is_admin) {
    dashboardCards.push({
      title: 'Admin Panel',
      icon: '⚙️',
      iconBg: 'linear-gradient(135deg, #38a169, #2f855a)', // A distinct color for admin
      content: 'Manage challenges, review submissions, and administer user data.',
      action: 'Admin Panel',
      clickable: true
    });
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.welcome}>Welcome back, {user?.name || 'User'}!</h1>
          <p style={styles.userEmail}>{user?.email || 'N/A'}</p>
        </div>
        <button style={styles.logoutButton} onClick={onLogout}>
          Logout
        </button>
      </div>
      
      <div style={styles.mainContent}>
        {dashboardCards.map((card, index) => (
          <div key={index} style={styles.card}> 
            <h3 style={styles.cardTitle}>
              <div style={{...styles.icon, background: card.iconBg}}>
                {card.icon}
              </div>
              {card.title}
            </h3>
            <p style={styles.cardContent}>{card.content}</p>
            {card.clickable ? (
              <button 
                style={styles.challengeButton}
                onClick={() => handleNavigation(card.action)}
                onMouseEnter={(e) => {
                  e.target.style.transform = 'translateY(-2px)';
                  e.target.style.boxShadow = '0 8px 25px rgba(0, 0, 0, 0.15)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = 'none';
                }}
              >
                {card.action}
              </button>
            ) : (
              <span style={styles.comingSoon}>Coming Soon</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;
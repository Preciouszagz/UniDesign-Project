import React from 'react';

const WelcomePage = ({ onGetStarted }) => {
  const styles = {
    container: {
      minHeight: '100vh',
      width: '100%',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      position: 'relative',
      overflow: 'hidden',
      margin: 0,
      padding: 0,
      boxSizing: 'border-box',
    },
    
    backgroundAnimation: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: `
        radial-gradient(circle at 20% 80%, rgba(120, 119, 198, 0.3) 0%, transparent 50%),
        radial-gradient(circle at 80% 20%, rgba(255, 119, 198, 0.3) 0%, transparent 50%),
        radial-gradient(circle at 40% 40%, rgba(120, 219, 255, 0.3) 0%, transparent 50%)
      `,
      animation: 'float 6s ease-in-out infinite',
    },
    
    card: {
      background: 'rgba(255, 255, 255, 0.95)',
      backdropFilter: 'blur(20px)',
      borderRadius: '25px',
      padding: '40px 50px',
      textAlign: 'center',
      maxWidth: '900px',
      width: '90%',
      margin: '0 auto',
      boxShadow: '0 25px 50px rgba(0, 0, 0, 0.2)',
      border: '1px solid rgba(255, 255, 255, 0.3)',
      position: 'relative',
      zIndex: 1,
      animation: 'slideUp 0.8s ease-out',
    },
    
    title: {
      fontSize: '3.5rem',
      fontWeight: '800',
      background: 'linear-gradient(135deg, #667eea, #764ba2)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      marginBottom: '20px',
      lineHeight: '1.2',
    },
    
    subtitle: {
      fontSize: '1.3rem',
      color: '#4a5568',
      marginBottom: '40px',
      lineHeight: '1.6',
      fontWeight: '400',
    },
    
    button: {
      background: 'linear-gradient(135deg, #667eea, #764ba2)',
      color: 'white',
      border: 'none',
      padding: '18px 40px',
      fontSize: '1.1rem',
      fontWeight: '600',
      borderRadius: '50px',
      cursor: 'pointer',
      transition: 'all 0.3s ease',
      boxShadow: '0 10px 25px rgba(102, 126, 234, 0.3)',
      position: 'relative',
      overflow: 'hidden',
    },
    
    buttonHover: {
      transform: 'translateY(-2px)',
      boxShadow: '0 15px 35px rgba(102, 126, 234, 0.4)',
    },
    
    features: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
      gap: '30px',
      marginTop: '60px',
      marginBottom: '40px',
    },
    
    feature: {
      textAlign: 'center',
      padding: '20px',
    },
    
    featureIcon: {
      width: '60px',
      height: '60px',
      background: 'linear-gradient(135deg, #667eea, #764ba2)',
      borderRadius: '50%',
      margin: '0 auto 15px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: '24px',
      color: 'white',
      boxShadow: '0 10px 25px rgba(102, 126, 234, 0.3)',
    },
    
    featureTitle: {
      fontSize: '1.1rem',
      fontWeight: '600',
      color: '#2d3748',
      marginBottom: '8px',
    },
    
    featureDesc: {
      fontSize: '0.95rem',
      color: '#718096',
      lineHeight: '1.5',
    },
  };

  const [buttonHovered, setButtonHovered] = React.useState(false);

  return (
    <>
      <style>
        {`
          @keyframes float {
            0%, 100% { transform: translateY(0px) rotate(0deg); }
            33% { transform: translateY(-10px) rotate(1deg); }
            66% { transform: translateY(5px) rotate(-1deg); }
          }
          
          @keyframes slideUp {
            from {
              opacity: 0;
              transform: translateY(30px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
          
          @media (max-width: 768px) {
            .welcome-title {
              font-size: 2.5rem !important;
            }
            .welcome-card {
              padding: 40px 30px !important;
            }
          }
        `}
      </style>
      
      <div style={styles.container}>
        <div style={styles.backgroundAnimation}></div>
        
        <div style={styles.card} className="welcome-card">
          <h1 style={styles.title} className="welcome-title">
            Welcome to UniDesign!
          </h1>
          
          <p style={styles.subtitle}>
            Unleash your creativity and showcase your design skills through exciting challenges.
            Join a community of talented designers and level up your craft.
          </p>
          
          <div style={styles.features}>
            <div style={styles.feature}>
              <div style={styles.featureIcon}>🎨</div>
              <h3 style={styles.featureTitle}>Creative Challenges</h3>
              <p style={styles.featureDesc}>Weekly design challenges to push your boundaries</p>
            </div>
            
            <div style={styles.feature}>
              <div style={styles.featureIcon}>👥</div>
              <h3 style={styles.featureTitle}>Community</h3>
              <p style={styles.featureDesc}>Connect with designers from around the world</p>
            </div>
            
            <div style={styles.feature}>
              <div style={styles.featureIcon}>🏆</div>
              <h3 style={styles.featureTitle}>Recognition</h3>
              <p style={styles.featureDesc}>Get featured and build your design portfolio</p>
            </div>
          </div>
          
          <button
            style={{
              ...styles.button,
              ...(buttonHovered ? styles.buttonHover : {})
            }}
            onMouseEnter={() => setButtonHovered(true)}
            onMouseLeave={() => setButtonHovered(false)}
            onClick={onGetStarted}
          >
            Get Started Today
          </button>
        </div>
      </div>
    </>
  );
};

export default WelcomePage;
import Container from 'react-bootstrap/Container';
import Nav from 'react-bootstrap/Nav';
import Navbar from 'react-bootstrap/Navbar';
import styles from "./navbar.module.css"
function NavigationBar() {
  return (
  <Navbar expand="lg" className={`bg-body-tertiary ${styles.contenedor}`}>
  <Container className={`${styles.fondo_navbar} w-100 justify-content-between`}>
      <Navbar.Brand href="#home" className={styles.color_basic}>
        StikSound
      </Navbar.Brand>

      <Navbar.Toggle aria-controls="basic-navbar-nav" />

      <div className={styles.contenedor_accioens}>
      <Navbar.Collapse id="basic-navbar-nav" className="flex-grow-0">
        <Nav className={styles.color_basic}>
          <Nav.Link href="#home" className={styles.color_basic}>Home</Nav.Link>
          <Nav.Link href="#link" className={styles.color_basic}>Link</Nav.Link>
        </Nav>
      </Navbar.Collapse>
      </div>
    </Container>
  </Navbar>
    )
}

export default NavigationBar
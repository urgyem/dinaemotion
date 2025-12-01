<h1 id="dinaemotion">🎨 Dinaemotion</h1>
<blockquote>
<p>Dinámica de emociones interactiva en tiempo real mediante WebRTC.</p>
</blockquote>
<p><strong>Dinaemotion</strong> es una aplicación web diseñada para facilitar dinámicas de grupo, retrospectivas o sesiones de terapia grupal. Permite a un <strong>moderador</strong> lanzar una pregunta a una audiencia y que los <strong>participantes</strong> respondan seleccionando metáforas visuales (imágenes) desde sus dispositivos móviles en tiempo real.</p>
<p>La aplicación funciona totalmente en el navegador (Client-side) utilizando tecnología P2P (Peer-to-Peer), por lo que <strong>no requiere servidor de base de datos ni backend</strong>.</p>
<h2 id="funcionalidades">🚀 Funcionalidades</h2>
<h3 id="modomoderador">👑 Modo Moderador</h3>
<ul>
<li><p><strong>Creación de Sala:</strong> Generación automática de un código de sesión único.</p>
</li>
<li><p><strong>Gestión de Preguntas:</strong> Lanzamiento de preguntas en tiempo real a todos los conectados.</p>
</li>
<li><p><strong>Panel de Control:</strong> Visualización de participantes conectados y estado de sus respuestas.</p>
</li>
<li><p><strong>Conexión Fácil:</strong> Generación automática de código QR y enlace directo para compartir.</p>
</li>
<li><p><strong>Proyección:</strong> Vista proyectable de las respuestas seleccionadas (ideal para pantallas grandes).</p>
</li>
</ul>
<h3 id="modoparticipante">👤 Modo Participante</h3>
<ul>
<li><p><strong>Acceso Rápido:</strong> Ingreso mediante escaneo de QR o enlace directo.</p>
</li>
<li><p><strong>Interfaz Intuitiva:</strong> Selección de 2 imágenes (de un banco de 60) que representen su respuesta.</p>
</li>
<li><p><strong>Feedback Visual:</strong> Notificaciones de estado y confirmación de envío.</p>
</li>
<li><p><strong>Privacidad:</strong> No requiere registro, solo un nombre temporal para la sesión.</p>
</li>
</ul>
<h2 id="tecnologíasutilizadas">🛠️ Tecnologías Utilizadas</h2>
<ul>
<li><p><strong>HTML5 &amp; CSS3:</strong> Estructura semántica y diseño responsivo.</p>
</li>
<li><p><strong>Tailwind CSS:</strong> Estilizado moderno vía CDN.</p>
</li>
<li><p><strong>JavaScript (Vanilla):</strong> Lógica de la aplicación sin frameworks pesados.</p>
</li>
<li><p><strong>PeerJS (WebRTC):</strong> Comunicación en tiempo real entre navegadores sin servidor central.</p>
</li>
<li><p><strong>QRCode.js:</strong> Generación de códigos QR en el cliente.</p>
</li>
</ul>
<h2 id="estructuradelproyecto">📂 Estructura del Proyecto</h2>
<pre><code>/
├── index.html      # Punto de entrada único (Single Page Application simulada)
├── styles.css      # Estilos personalizados y animaciones
├── app.js          # Lógica principal, gestión de PeerJS y UI
├── favicon.jpg     # Icono de la web
├── portada.jpg     # Imagen para el banner/home
└── img/            # Carpeta con los assets
    ├── 1.jpg       # Imágenes de las emociones (1.jpg a 60.jpg)
    ├── ...
    └── 60.jpg
</code></pre>
<h2 id="instalaciónydesplieguelocal">🔧 Instalación y Despliegue Local</h2>
<p>Al ser una aplicación estática, no necesitas instalar Node.js ni bases de datos.</p>
<ol>
<li><p><strong>Clonar el repositorio:</strong></p>
<pre><code>git clone [https://github.com/tu-usuario/dinaemotion.git](https://github.com/tu-usuario/dinaemotion.git)
</code></pre>
</li>
<li><p><strong>Añadir las imágenes:</strong> Asegúrate de tener 60 imágenes numeradas del <code>1.jpg</code> al <code>60.jpg</code> dentro de la carpeta <code>/img</code>.</p>
</li>
<li><p><strong>Ejecutar:</strong></p>
<ul>
<li><p>Opción A: Abre el archivo <code>index.html</code> directamente en tu navegador (nota: algunas funciones de WebRTC pueden requerir un entorno seguro o localhost real).</p>
</li>
<li><p>Opción B (Recomendada): Usa una extensión como "Live Server" en VS Code o corre un servidor simple de Python:</p>
<pre><code>python3 -m http.server
</code></pre>
</li>
</ul>
</li>
</ol>
<h2 id="desplieguedeploy">🌐 Despliegue (Deploy)</h2>
<p>Esta aplicación es perfecta para alojarse en servicios gratuitos de sitios estáticos:</p>
<ul>
<li><p><strong>GitHub Pages:</strong> Ve a Settings &gt; Pages y selecciona la rama <code>main</code>.</p>
</li>
<li><p><strong>Netlify / Vercel:</strong> Simplemente arrastra la carpeta del proyecto.</p>
</li>
</ul>
<blockquote>
<p><strong>⚠️ Nota Importante sobre WebRTC:</strong> Para que la conexión PeerJS funcione correctamente a través de internet (fuera de tu red local), la página debe servirse a través de <strong>HTTPS</strong>. GitHub Pages y Netlify lo proveen automáticamente.</p>
</blockquote>
<h2 id="configuraciónwebrtc">⚙️ Configuración WebRTC</h2>
<p>El archivo <code>app.js</code> incluye una configuración para servidores TURN/STUN (actualmente usando <strong>Metered.ca</strong>).</p>
<p>Si deseas usar tu propia cuenta o credenciales:</p>
<ol>
<li><p>Ve a <code>app.js</code>.</p>
</li>
<li><p>Busca la constante <code>peerConfig</code>.</p>
</li>
<li><p>Reemplaza las credenciales <code>iceServers</code> con las tuyas propias.</p>
</li>
</ol>
<pre><code>const peerConfig = {
  config: {
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" }, // STUN público de Google
      // Añade aquí tus servidores TURN si es necesario
    ],
  },
};
</code></pre>
<h2 id="contribución">🤝 Contribución</h2>
<p>¡Las contribuciones son bienvenidas! Si tienes ideas para mejorar la interfaz o la estabilidad de la conexión:</p>
<ol>
<li><p>Haz un Fork del proyecto.</p>
</li>
<li><p>Crea una rama (<code>git checkout -b feature/NuevaMejora</code>).</p>
</li>
<li><p>Haz Commit (<code>git commit -m 'Añadir nueva mejora'</code>).</p>
</li>
<li><p>Haz Push (<code>git push origin feature/NuevaMejora</code>).</p>
</li>
<li><p>Abre un Pull Request.</p>
</li>
</ol>
<h2 id="licencia">📄 Licencia</h2>
<p>Este proyecto está bajo la Licencia MIT - eres libre de usarlo y modificarlo.</p>

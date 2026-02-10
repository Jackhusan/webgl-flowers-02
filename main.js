import * as THREE from 'https://cdn.skypack.dev/three@0.133.1/build/three.module'

const canvas = document.querySelector('#canvas')
const cleanBtn = document.querySelector('.clean-btn')

let clickCount = 0
let lockFlower = false
let isTouchScreen = false

const phrases = [
  '給你看看我頭頂',
  '向日葵跟你打招呼',
  '少林功夫好耶',
  '請斗內我植髮',
  'YES BABY'
]

const pointer = { x: 0.5, y: 0.5, clicked: false, vanishCanvas: false }

const renderer = new THREE.WebGLRenderer({ canvas, alpha: true })
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))

const sceneShader = new THREE.Scene()
const sceneBasic = new THREE.Scene()
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
const clock = new THREE.Clock()

const targets = [
  new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight),
  new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight),
]

// ✅ 用最穩的 URL 寫法（GitHub Pages 子路徑不會迷路）
const loader = new THREE.TextureLoader()
const revealUrl = new URL('./asset/reveal.jpg', import.meta.url).href

let revealReady = false
const revealTex = loader.load(
  revealUrl,
  () => {
    revealReady = true
    console.log('reveal loaded OK:', revealUrl)
  },
  undefined,
  (err) => {
    revealReady = false
    console.error('reveal load error:', revealUrl, err)
  }
)
revealTex.minFilter = THREE.LinearFilter
revealTex.magFilter = THREE.LinearFilter
revealTex.generateMipmaps = false

const shaderMaterial = new THREE.ShaderMaterial({
  uniforms: {
    u_texture: { value: null },
    u_ratio: { value: window.innerWidth / window.innerHeight },
    u_cursor: { value: new THREE.Vector2() },
    u_stop_time: { value: 0 },
    u_stop_randomizer: { value: new THREE.Vector2(Math.random(), Math.random()) },
    u_clean: { value: 1 },

    u_revealTex: { value: revealTex },
    u_revealCenter: { value: new THREE.Vector2(0.5, 0.5) },
    u_revealProgress: { value: 0 },
    u_revealActive: { value: 0 },
  },
  vertexShader: document.getElementById('vertexShader').textContent,
  fragmentShader: document.getElementById('fragmentShader').textContent,
})

const basicMaterial = new THREE.MeshBasicMaterial()
const geo = new THREE.PlaneGeometry(2, 2)
sceneShader.add(new THREE.Mesh(geo, shaderMaterial))
sceneBasic.add(new THREE.Mesh(geo, basicMaterial))

function spawnText(clientX, clientY) {
  const text = phrases[Math.floor(Math.random() * phrases.length)]
  const el = document.createElement('div')
  el.textContent = text
  el.style.position = 'fixed'
  el.style.left = clientX + 'px'
  el.style.top = clientY + 'px'
  el.style.color = '#fff'
  el.style.fontFamily = 'system-ui, -apple-system, Segoe UI, Arial'
  el.style.textShadow = '0 2px 12px rgba(0,0,0,.65)'
  el.style.transform = 'translate(-50%,-50%)'
  el.style.pointerEvents = 'none'
  el.style.whiteSpace = 'nowrap'
  el.style.zIndex = '10'
  el.style.animation = 'fade 1.2s ease forwards'
  document.body.appendChild(el)
  setTimeout(() => el.remove(), 1300)
}

function handleTap(clientX, clientY) {
  clickCount++

  const x = clientX / window.innerWidth
  const y = clientY / window.innerHeight

  // 1~4 次：種花
  if (clickCount <= 4 && !lockFlower) {
    pointer.x = x
    pointer.y = y
    pointer.clicked = true
    return
  }

  // 第 5 次：擴散浮現圖片（並停止種花）
  if (clickCount === 5) {
    lockFlower = true
    shaderMaterial.uniforms.u_revealCenter.value.set(x, 1 - y)

    if (revealReady) {
      shaderMaterial.uniforms.u_revealActive.value = 1
      shaderMaterial.uniforms.u_revealProgress.value = 0
    } else {
      // 圖片還沒載好：先提示，下一次點擊會變第6次噴字
      console.warn('reveal texture not ready yet. wait a moment and click clean then try again.')
    }
    return
  }

  // 第 6 次(含)之後：噴字
  if (clickCount >= 6) {
    spawnText(clientX, clientY)
  }
}

window.addEventListener('click', (e) => {
  if (!isTouchScreen) handleTap(e.clientX, e.clientY)
})

window.addEventListener('touchstart', (e) => {
  isTouchScreen = true
  const t = e.targetTouches[0]
  handleTap(t.clientX, t.clientY)
})

cleanBtn.onclick = () => {
  // 清畫面（你 shader 有 u_clean，我沿用）
  pointer.vanishCanvas = true
  setTimeout(() => (pointer.vanishCanvas = false), 60)

  clickCount = 0
  lockFlower = false
  shaderMaterial.uniforms.u_revealActive.value = 0
  shaderMaterial.uniforms.u_revealProgress.value = 0

  // 順便清掉還在動畫的文字
  document.querySelectorAll('div[style*="animation: fade"]').forEach((n) => n.remove())
}

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight)
  shaderMaterial.uniforms.u_ratio.value = window.innerWidth / window.innerHeight

  // render target 也要重建，不然拉伸/模糊/黑邊
  targets[0].setSize(window.innerWidth, window.innerHeight)
  targets[1].setSize(window.innerWidth, window.innerHeight)
})

function render() {
  shaderMaterial.uniforms.u_clean.value = pointer.vanishCanvas ? 0 : 1
  shaderMaterial.uniforms.u_texture.value = targets[0].texture

  if (pointer.clicked && !lockFlower) {
    shaderMaterial.uniforms.u_cursor.value.set(pointer.x, 1 - pointer.y)
    shaderMaterial.uniforms.u_stop_randomizer.value.set(Math.random(), Math.random())
    shaderMaterial.uniforms.u_stop_time.value = 0
    pointer.clicked = false
  }

  if (shaderMaterial.uniforms.u_revealActive.value > 0) {
    shaderMaterial.uniforms.u_revealProgress.value = Math.min(
      1,
      shaderMaterial.uniforms.u_revealProgress.value + clock.getDelta() * 0.35
    )
  }

  shaderMaterial.uniforms.u_stop_time.value += clock.getDelta()

  renderer.setRenderTarget(targets[1])
  renderer.render(sceneShader, camera)

  basicMaterial.map = targets[1].texture
  renderer.setRenderTarget(null)
  renderer.render(sceneBasic, camera)

  targets.reverse()
  requestAnimationFrame(render)
}

render()

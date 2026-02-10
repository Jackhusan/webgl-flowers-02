import * as THREE from 'https://cdn.skypack.dev/three@0.133.1/build/three.module'

const canvas = document.querySelector('#canvas')
const cleanBtn = document.querySelector('.clean-btn')

let clickCount = 0
let lockFlower = false

const phrases = [
  '給你看看我頭頂',
  '向日葵跟你打招呼',
  '少林功夫好耶',
  '請斗內我植髮',
  'YES BABY'
]

const pointer = { x: 0.5, y: 0.5, clicked: false }

const renderer = new THREE.WebGLRenderer({ canvas, alpha:true })
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))

const sceneShader = new THREE.Scene()
const sceneBasic = new THREE.Scene()
const camera = new THREE.OrthographicCamera(-1,1,1,-1,0,1)
const clock = new THREE.Clock()

const targets = [
  new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight),
  new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight),
]

const revealTex = new THREE.TextureLoader().load('./asset/reveal.jpg')

const shaderMaterial = new THREE.ShaderMaterial({
  uniforms:{
    u_texture:{value:null},
    u_ratio:{value:window.innerWidth/window.innerHeight},
    u_cursor:{value:new THREE.Vector2()},
    u_stop_time:{value:0},
    u_stop_randomizer:{value:new THREE.Vector2()},
    u_clean:{value:1},

    u_revealTex:{value:revealTex},
    u_revealCenter:{value:new THREE.Vector2(.5,.5)},
    u_revealProgress:{value:0},
    u_revealActive:{value:0},
  },
  vertexShader:document.getElementById('vertexShader').textContent,
  fragmentShader:document.getElementById('fragmentShader').textContent
})

const basicMaterial = new THREE.MeshBasicMaterial()
const geo = new THREE.PlaneGeometry(2,2)
sceneShader.add(new THREE.Mesh(geo, shaderMaterial))
sceneBasic.add(new THREE.Mesh(geo, basicMaterial))

window.addEventListener('click', e=>{
  clickCount++
  const x = e.clientX / window.innerWidth
  const y = e.clientY / window.innerHeight

  if (clickCount <= 4 && !lockFlower){
    pointer.x = x
    pointer.y = y
    pointer.clicked = true
  }

  if (clickCount === 5){
    lockFlower = true
    shaderMaterial.uniforms.u_revealCenter.value.set(x, 1-y)
    shaderMaterial.uniforms.u_revealActive.value = 1
    shaderMaterial.uniforms.u_revealProgress.value = 0
  }

  if (clickCount >= 6){
    const text = phrases[Math.floor(Math.random()*phrases.length)]
    const el = document.createElement('div')
    el.textContent = text
    el.style.position='fixed'
    el.style.left=e.clientX+'px'
    el.style.top=e.clientY+'px'
    el.style.color='#fff'
    el.style.transform='translate(-50%,-50%)'
    el.style.pointerEvents='none'
    el.style.animation='fade 1.2s ease forwards'
    document.body.appendChild(el)
    setTimeout(()=>el.remove(),1200)
  }
})

cleanBtn.onclick=()=>{
  clickCount=0
  lockFlower=false
  shaderMaterial.uniforms.u_revealActive.value=0
}

function render(){
  shaderMaterial.uniforms.u_texture.value = targets[0].texture

  if (pointer.clicked && !lockFlower){
    shaderMaterial.uniforms.u_cursor.value.set(pointer.x,1-pointer.y)
    shaderMaterial.uniforms.u_stop_randomizer.value.set(Math.random(),Math.random())
    shaderMaterial.uniforms.u_stop_time.value=0
    pointer.clicked=false
  }

  if (shaderMaterial.uniforms.u_revealActive.value>0){
    shaderMaterial.uniforms.u_revealProgress.value = Math.min(
      1,
      shaderMaterial.uniforms.u_revealProgress.value + clock.getDelta()*0.35
    )
  }

  shaderMaterial.uniforms.u_stop_time.value += clock.getDelta()

  renderer.setRenderTarget(targets[1])
  renderer.render(sceneShader,camera)
  basicMaterial.map = targets[1].texture
  renderer.setRenderTarget(null)
  renderer.render(sceneBasic,camera)

  targets.reverse()
  requestAnimationFrame(render)
}

render()

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { shareApi } from '../../api'
import { ErrorState, Loading } from '../../components/common'
import { MODE_LABEL, fmtDate } from '../../utils/format'
import Icon from '../../components/Icon'
import Logo from '../../components/Logo'
import AnimationPreview from '../../features/create/output/AnimationPreview'
import { STYLES } from '../../features/create/constants'
import '../../features/create/create.css'
import './share.css'

/** 로그인 없이 보는 공개 공유 페이지. 소유자가 공유를 끄면 404 안내. */
export default function SharePage() {
  const { token } = useParams()
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    shareApi
      .get(token)
      .then(setData)
      .catch((e) => setError(e))
  }, [token])

  const img = shareApi.imageUrl(token)
  const styleLabel = STYLES.find((s) => s.key === (data?.style || ''))?.label

  return (
    <div className="create-page share-page">
      <header className="create-header">
        <div className="create-header-row">
          <Logo height={22} />
          <Link to="/create" className="btn btn-sm btn-primary" style={{ marginLeft: 'auto' }}>
            나도 만들어 보기
          </Link>
        </div>
      </header>
      <main className="share-main">
        {!data && !error && <Loading dark />}
        {error && (
          <ErrorState dark message={error.status === 404 ? '공유가 꺼졌거나 없는 링크예요.' : error.message} />
        )}
        {data && (
          <article className="share-card">
            <div className={`share-image ${data.mode === 'SPRITE' || data.mode === 'ANIMATION' ? 'checker' : ''}`}>
              {data.mode === 'ANIMATION' ? (
                <AnimationPreview src={img} cols={data.options?.cols || 4} rows={data.options?.rows || 2} frames={data.options?.frames} baseName={`herofactory-share-${token.slice(0, 6)}`} />
              ) : (
                <img src={img} alt={data.prompt || '공유된 게임 리소스'} />
              )}
            </div>
            <div className="share-info">
              <span className="share-mode">{MODE_LABEL[data.mode]}</span>
              <h1>{data.prompt || '스케치로 만든 리소스'}</h1>
              <dl>
                <div><dt>만든 사람</dt><dd>{data.author}</dd></div>
                <div><dt>스타일</dt><dd>{styleLabel} {data.styleLevel}</dd></div>
                <div><dt>시드</dt><dd>{data.seed}</dd></div>
                <div><dt>만든 날</dt><dd>{fmtDate(data.createdAt)}</dd></div>
              </dl>
              <a className="btn btn-ghost-dark" href={`${img}&download=true`} download>
                <Icon name="download" size={16} /> 이미지 저장
              </a>
              <p className="share-cta">
                <strong>상상만 하세요, 나머진 저희가.</strong>
                <br />
                HERO FACTORY에서 스케치와 설명만으로 게임 리소스를 만들어 보세요.
              </p>
            </div>
          </article>
        )}
      </main>
    </div>
  )
}

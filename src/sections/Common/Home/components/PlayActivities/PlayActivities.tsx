import './PlayActivities.scss';
import { useState, type CSSProperties, type ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { trackEvent } from '@/analytics/analytics';
import { useLinks } from '@/app/useLinks';
import { toyColorUrl, toyScale, toySilhouetteUrl, type ToyName } from '@/constants/toys';

/** Age stages; each is also the shop URL's alias for that age range. */
type Stage = '0-6' | '6-12' | '12-24' | '24-36' | '36-plus';

const STAGES: readonly Stage[] = ['0-6', '6-12', '12-24', '24-36', '36-plus'];

/** Toy drawings, one per play type in the stage's order: in colour at rest, a silhouette on hover. */
const ILLUSTRATIONS: Record<Stage, readonly ToyName[]> = {
  '0-6': ['soft-book', 'teether', 'rattle'],
  '6-12': ['sorter', 'cups', 'top'],
  '12-24': ['shape-puzzle', 'pyramid', 'elephant', 'drum'],
  '24-36': ['blocks', 'puzzle-piece', 'lacing', 'teapot'],
  '36-plus': ['balance-board', 'domino', 'house-and-car', 'abc-blocks'],
};

/**
 * Play types per age. The cards only inform: hovering or focusing one shows what the play means.
 * The link under them opens the shop on the stage's age.
 */
const PlayActivities = (): ReactElement => {
  const { t } = useTranslation('commonSection');
  const links = useLinks();
  const [stage, setStage] = useState<Stage>('0-6');
  const ages = t('home.ages', { returnObjects: true });
  const activities = t('home.activities', { returnObjects: true })[stage];

  return (
    <section className="container play-activities">
      <div className="play-activities__card">
        <h2 className="play-activities__title">{t('home.activitiesTitle')}</h2>

        <div className="play-activities__tabs" role="tablist">
          {STAGES.map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={stage === value}
              aria-controls="play-activities-panel"
              className={clsx(
                'play-activities__tab',
                stage === value && 'play-activities__tab--active'
              )}
              onClick={() => setStage(value)}
            >
              {ages[value]}
            </button>
          ))}
        </div>

        <ul
          id="play-activities-panel"
          role="tabpanel"
          className="play-activities__list"
          style={{ '--columns': activities.length } as CSSProperties}
        >
          {activities.map((activity, index) => (
            <li key={activity.title}>
              {/* Both faces share one grid cell and stay laid out, so showing the explanation
                  never changes the card's size. */}
              <div
                className="play-activities__item"
                tabIndex={0}
                style={{ '--toy-scale': toyScale(ILLUSTRATIONS[stage][index]) } as CSSProperties}
              >
                <span className="play-activities__face play-activities__face--rest">
                  <img
                    src={toyColorUrl(ILLUSTRATIONS[stage][index])}
                    alt=""
                    className="play-activities__image"
                  />
                  <span className="play-activities__item-title">{activity.title}</span>
                </span>
                <span className="play-activities__face play-activities__face--hover">
                  <img
                    src={toySilhouetteUrl(ILLUSTRATIONS[stage][index])}
                    alt=""
                    className="play-activities__image play-activities__image--hover"
                  />
                  <span
                    className="play-activities__item-title play-activities__item-title--hover"
                    aria-hidden="true"
                  >
                    {activity.title}
                  </span>
                  <span className="play-activities__item-text">{activity.text}</span>
                </span>
              </div>
            </li>
          ))}
        </ul>

        <Link
          to={`${links.shop}?age=${stage}`}
          className="play-activities__explore"
          onClick={() => trackEvent('play_activity_click', { age_group: stage })}
        >
          {t('home.activitiesExplore', { age: ages[stage] })}
          <img src="/icons/arrow-right.svg" alt="" width={24} height={24} />
        </Link>
      </div>
    </section>
  );
};

export default PlayActivities;

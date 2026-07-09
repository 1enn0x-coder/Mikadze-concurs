import "./collaboration-rail.css";

import collaboration1 from "../assets/collaboration/collab-1.jpg";
import collaboration2 from "../assets/collaboration/collab-2.jpg";
import collaboration3 from "../assets/collaboration/collab-3.jpg";
import collaboration4 from "../assets/collaboration/collab-4.jpg";
import collaboration5 from "../assets/collaboration/collab-5.jpg";

const COLLABORATION_IMAGES = [
  collaboration1,
  collaboration2,
  collaboration3,
  collaboration4,
  collaboration5,
];

function CollaborationImageGroup({ duplicate = false }) {
  return (
    <div
      className={`sf-collaboration-rail__group${
        duplicate ? " sf-collaboration-rail__group--duplicate" : ""
      }`}
      aria-hidden={duplicate ? "true" : undefined}
    >
      {COLLABORATION_IMAGES.map((image, index) => (
        <figure
          className="sf-collaboration-rail__item"
          key={`${duplicate ? "duplicate" : "original"}-${index}`}
        >
          <img
            className="sf-collaboration-rail__image"
            src={image}
            alt={
              duplicate
                ? ""
                : `MIKADZE × NAKREBI collaboration look ${index + 1}`
            }
            loading="lazy"
            decoding="async"
          />
        </figure>
      ))}
    </div>
  );
}

export default function CollaborationRail() {
  return (
    <section
      className="sf-collaboration-rail"
      aria-labelledby="collaboration-rail-title"
    >
      <div className="sf-container sf-collaboration-rail__heading">
        <p className="sf-collaboration-rail__eyebrow">COLLABORATION</p>

        <h2
          className="sf-collaboration-rail__title"
          id="collaboration-rail-title"
        >
          MIKADZE × NAKREBI
        </h2>
      </div>

      <div className="sf-collaboration-rail__viewport">
        <div className="sf-collaboration-rail__track">
          <CollaborationImageGroup />
          <CollaborationImageGroup duplicate />
        </div>
      </div>
    </section>
  );
}
